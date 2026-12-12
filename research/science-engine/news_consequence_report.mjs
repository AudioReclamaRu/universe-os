import {verifyNewsConsequenceMap} from "./news_consequences.mjs";

function safeText(value){
  return String(value).replace(/\r?\n/g," ").replace(/[\\`*_{}\[\]<>|]/g,"\\$&");
}
function list(lines,label,values){
  lines.push(`**${label}:**`);
  for(const value of values) lines.push(`- ${safeText(value)}`);
}

export function renderNewsConsequenceReport(map,parent,children,runnerSource=""){
  if(!verifyNewsConsequenceMap(map,parent,children,runnerSource)) throw Error("news-consequence map replay failed before report rendering");
  const lines=[
    "# Ухо Планеты — последствия и проверяемые признаки",
    "",
    `- Прогноз-событие: \`${safeText(parent.id)}\``,
    `- Вероятность прогноза-события: ${parent.probability_integer} целочисленных пунктов по шкале ${parent.probability_scale_integer}; срок \`${parent.resolution_deadline_utc}\`; статус \`${parent.outcome_status}\`.`,
    `- Карта последствий: \`${safeText(map.id)}\``,
    `- Время регистрации (UTC): \`${map.registered_at_utc}\``,
    `- Сертификат карты SHA-256: \`${map.map_sha256}\``,
    "",
    "Карта описывает условные следствия. Она не доказывает причинность и не является рыночным сигналом.",
    ""
  ];
  for(const chain of map.chains){
    lines.push(`## ${safeText(chain.id)}`,"",
      `**Условие:** ${safeText(chain.trigger_condition)}`,
      `**Предлагаемый механизм:** ${safeText(chain.mechanism_statement)}`,
      `**Ожидаемое следствие:** ${safeText(chain.expected_consequence)}`,
      `**Класс основания:** \`${chain.evidence_class}\``);
    if(chain.scoreability==="CHILD_FORECAST"){
      const child=children.find(item=>item.id===chain.child_forecast_id&&item.forecast_sha256===chain.child_forecast_sha256);
      if(!child) throw Error("verified child forecast disappeared before report rendering");
      lines.push(`**Проверка следствия:** дочерний прогноз \`${safeText(child.id)}\`; вероятность ${child.probability_integer} целочисленных пунктов по шкале ${child.probability_scale_integer}; срок \`${child.resolution_deadline_utc}\`; статус \`${child.outcome_status}\`.`);
    }else{
      lines.push(`**Проверка следствия:** НЕ ОЦЕНИВАЕТСЯ — ${safeText(chain.scoreability_blocker)}`);
    }
    lines.push("");
    list(lines,"Что наблюдать",chain.observable_signals);
    list(lines,"Что опровергнет цепочку",chain.falsifiers);
    list(lines,"Другие возможные причины наблюдаемого эффекта",chain.confounders);
    lines.push(
      `**ASTRAEA:** только наблюдение \`${chain.astraea_shadow.mode}\`; направление \`${chain.astraea_shadow.direction_status}\`.`,
      `**Ограничения ASTRAEA:** ${safeText(chain.astraea_shadow.abstain_conditions.join("; "))}.`,
      `**Запрещённые действия:** ${chain.astraea_shadow.forbidden_actions.map(safeText).join(", ")}.`,
      "**Источники:**"
    );
    for(const source of chain.source_refs){
      lines.push(`- ${safeText(source.role)} — ${safeText(source.url)}; получен ${source.retrieved_at_utc}; ${safeText(source.locator_status)}.`);
    }
    lines.push("");
  }
  return lines.join("\n");
}
