#!/usr/bin/env python3
"""Read-only retrospective log audit. No trading, network, or raw-log output."""
import argparse
import collections
import decimal
import hashlib
import json
import pathlib
import re

LINE = re.compile(r'^(\d\d):(\d\d):(\d\d)\.(\d{3})\s*\|.*?\|\s*\[([^]]+)\]\s*(.*)$')
ENTER = re.compile(r'^(\S+) (buy|sell) qty=(\S+) price=(\S+)(?:\s|$)')
RESULT = re.compile(r'^(\S+) ok=(?:True|False) status=(\S+)(?:\s|$)')
SET = re.compile(r'^(\S+) for (\d+)s(?:\s|$)')
TRACKED = {'EXEC ENTER', 'BRIDGE RESULT', 'COOLDOWN'}


def parse(data):
    events = []
    previous = -1
    for number, line in enumerate(data.decode('utf-8-sig').splitlines(), 1):
        match = LINE.match(line)
        if not match or match[5] not in TRACKED:
            if any(f'[{tag}]' in line for tag in TRACKED):
                raise ValueError(f'Unparsed tracked event on line {number}')
            continue
        h, m, s, ms = map(int, match.groups()[:4])
        if h >= 24 or m >= 60 or s >= 60:
            raise ValueError('Invalid timestamp')
        time = ((h * 60 + m) * 60 + s) * 1000 + ms
        if time < previous:
            raise ValueError('Non-monotonic tracked timestamps; no implicit sorting')
        previous = time
        tag, body = match[5], match[6]
        if tag == 'EXEC ENTER':
            p = ENTER.match(body)
            if not p:
                raise ValueError('Malformed entry')
            symbol, side, qty, price = p.groups()
            qty, price = decimal.Decimal(qty), decimal.Decimal(price)
            if not all(v.is_finite() and v > 0 for v in (qty, price)):
                raise ValueError('Invalid quantity or price')
            events.append((time, number, tag, symbol, (side, qty, price)))
        elif tag == 'BRIDGE RESULT':
            p = RESULT.match(body)
            if not p:
                raise ValueError('Malformed result')
            events.append((time, number, tag, p[1], p[2]))
        else:
            p = SET.match(body)
            if not p or int(p[2]) <= 0:
                raise ValueError('Malformed cooldown')
            events.append((time, number, tag, p[1], int(p[2]) * 1000))
    return events


def score(rows, name):
    tp = sum(r[name] and r['y'] for r in rows)
    fp = sum(r[name] and not r['y'] for r in rows)
    fn = sum(not r[name] and r['y'] for r in rows)
    tn = len(rows) - tp - fp - fn
    return {'correct': tp + tn, 'total': len(rows), 'tp': tp, 'tn': tn, 'fp': fp, 'fn': fn}


def ambiguity(rows, key):
    groups = collections.defaultdict(collections.Counter)
    for r in rows:
        groups[key(r)][r['y']] += 1
    return {'classes': len(groups), 'mixed_classes': sum(len(c) > 1 for c in groups.values()),
            'unavoidable_errors': sum(sum(c.values()) - max(c.values()) for c in groups.values())}


def audit(events):
    pending, active, last_symbol = {}, {}, {}
    last_global = False
    rows, transitions = [], []
    announcements = 0
    symbols = sorted({e[3] for e in events if e[2] == 'EXEC ENTER'})
    shifted = {s: symbols[(i + 1) % len(symbols)] for i, s in enumerate(symbols)}
    wrong_active = {}
    first_after = set()
    for time, line, tag, symbol, payload in events:
        if tag == 'COOLDOWN':
            announcements += 1
            active[symbol] = (time, time + payload)
            if symbol in shifted:
                wrong_active[shifted[symbol]] = (time, time + payload)
            first_after.add(symbol)
        elif tag == 'EXEC ENTER':
            if symbol in pending:
                raise ValueError('Overlapping entries for one symbol: no unverified pairing')
            start, end = active.get(symbol, (-1, -1))
            ws, we = wrong_active.get(symbol, (-1, -1))
            # Equal-timestamp declarations are deliberately not considered prior.
            observed = start < time < end
            r = {'symbol': symbol, 'intent': payload, 'entry_line': line,
                 'never': False, 'global_persistence': last_global,
                 'symbol_persistence': last_symbol.get(symbol, False),
                 'state_channel': observed, 'wrong_symbol_control': ws < time < we,
                 'first_after': symbol in first_after and observed}
            if r['first_after']:
                first_after.remove(symbol)
            pending[symbol] = r
        else:
            if symbol not in pending:
                raise ValueError('Result without tracked entry')
            r = pending.pop(symbol)
            r['y'] = payload == 'rejected_cooldown'
            if r['first_after']:
                transitions.append(r)
            rows.append(r)
            last_global = last_symbol[symbol] = r['y']
    methods = ('never', 'global_persistence', 'symbol_persistence', 'state_channel', 'wrong_symbol_control')
    return {'entries': len(rows) + len(pending), 'completed': len(rows), 'unresolved': len(pending),
            'cooldown_announcements': announcements, 'cooldown_outcomes': sum(r['y'] for r in rows),
            'scores': {m: score(rows, m) for m in methods},
            'first_attempt_after_announcement': {m: score(transitions, m) for m in methods},
            'partitions': { 'symbol_side': ambiguity(rows, lambda r: (r['symbol'], r['intent'][0])),
                            'symbol_side_state': ambiguity(rows, lambda r: (r['symbol'], r['intent'][0], r['state_channel'])),
                            'intent': ambiguity(rows, lambda r: (r['symbol'], *r['intent'])),
                            'intent_state': ambiguity(rows, lambda r: (r['symbol'], *r['intent'], r['state_channel']))}}


def selftest():
    d = decimal.Decimal
    i = ('buy', d('1'), d('2'))
    e = [(1, 1, 'EXEC ENTER', 'a', i), (2, 2, 'BRIDGE RESULT', 'a', 'other'),
         (3, 3, 'COOLDOWN', 'a', 5), (4, 4, 'EXEC ENTER', 'a', i),
         (4, 5, 'BRIDGE RESULT', 'a', 'rejected_cooldown'),
         (8, 6, 'EXEC ENTER', 'a', i), (9, 7, 'BRIDGE RESULT', 'a', 'other'),
         (10, 8, 'EXEC ENTER', 'b', i)]
    a = audit(e)
    assert a['scores']['state_channel']['correct'] == 3
    assert a['scores']['symbol_persistence']['correct'] == 1
    assert a['unresolved'] == 1
    assert a['partitions']['intent']['unavoidable_errors'] == 1
    assert a['partitions']['intent_state']['unavoidable_errors'] == 0
    assert a['first_attempt_after_announcement']['state_channel']['correct'] == 1
    assert audit([(3, 1, 'COOLDOWN', 'a', 5), (3, 2, 'EXEC ENTER', 'a', i),
                  (4, 3, 'BRIDGE RESULT', 'a', 'other')])['scores']['state_channel']['correct'] == 1
    try:
        audit([(1, 1, 'EXEC ENTER', 'a', i), (2, 2, 'EXEC ENTER', 'a', i)])
    except ValueError:
        pass
    else:
        raise AssertionError('overlap not rejected')
    return 8


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('logs', nargs='*', type=pathlib.Path)
    args = ap.parse_args()
    out = {'scope': 'retrospective operational binary gate; not market prediction',
           'selftest_checks': selftest(), 'logs': []}
    for path in args.logs:
        data = path.read_bytes()
        out['logs'].append({'sha256': hashlib.sha256(data).hexdigest(),
                            'lines': len(data.decode('utf-8-sig').splitlines()), **audit(parse(data))})
    print(json.dumps(out, indent=2, sort_keys=True))


if __name__ == '__main__':
    main()
