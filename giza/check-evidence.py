import json,re,unittest
from pathlib import Path
p=Path(__file__).parent
d=json.loads((p/'registry.json').read_text())
html=(p/'index.html').read_text()
sm={o['id']:o for o in d['sources']}
objs={o['id']:o for o in d['objects']}
obs={o['id']:o for o in d['observations']}
class Evidence(unittest.TestCase):
 def test_catalogue(self):
  self.assertEqual((len(sm),len(objs),len(d['relations']),len(obs)),(39,110,122,275))
  self.assertEqual(len([s for s in d['slots'] if any(o['slot']==s['id'] for o in objs.values())]),12)
 def test_mersyankh_local(self):
  n=d['mersyankh_local_rooms']
  self.assertIsNone(n['frame_transform'])
  self.assertEqual(len(n['rooms']),4)
  self.assertTrue(all(not objs[r['object']]['coordinates'] for r in n['rooms']))
  self.assertEqual(obs[n['shaft']['shaft_depth_from_room_B']]['value'],5.13)
  self.assertEqual(obs['DUNHAM_SIMPSON_1974_MERSYANKH__MERSYANKH_III_BURIAL__floor_below_shaft_bottom']['value'],.32)
 def test_petrie_and_vyse_not_mixed(self):
  self.assertEqual(obs['PETRIE75_KHAFRE_wall_height_nw']['value'],206.4)
  o=obs['VYSE_PERRING_1840_SECOND_PYRAMID__KHAFRE_GREAT_CHAMBER__great_chamber_wall_height']
  self.assertEqual((o['value'],o['unit'],o['raw_as_published']),(5.8674,'m','19 ft 3 in'))
  self.assertIsNone(d['khafre_comparison']['lower_chamber_height_m'])
 def test_geology_and_crossview_sources(self):
  for key in ['SPHINX_MEMBER_I_II_CONTACT','SPHINX_MEMBER_II_III_CONTACT']:
   self.assertEqual(objs[key]['slot'],'interfaces_boundaries')
   self.assertIsNone(objs[key]['geometry'])
   rows=[r for r in d['relations'] if r['from']==key]
   self.assertEqual(len(rows),2)
   self.assertTrue(all(r['physical_energy_coupling']=='UNKNOWN' and r['to'] in objs for r in rows))
  expected=d['external_observation_sources']
  self.assertEqual(len(expected),7)
  self.assertTrue(all((o.get('evidence_url') or sm[o['source']]['url']).startswith('https://') for o in obs.values() if o['source'] in expected))
  self.assertEqual(d,json.loads(re.search(r'id="giza-live-registry" type="application/json">\n([\s\S]*?)\n</script>',html)[1]))
  self.assertIn('giza-document-observations',html)
if __name__=='__main__':unittest.main()
