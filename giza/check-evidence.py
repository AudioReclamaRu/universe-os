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
  self.assertEqual((len(sm),len(objs),len(d['relations']),len(obs)),(44,138,160,294))
  self.assertEqual(len([s for s in d['slots'] if any(o['slot']==s['id'] for o in objs.values())]),14)
 def test_new_evidence_scope(self):
  self.assertEqual(len([o for o in objs.values() if o['type']=='natural_process']),5)
  for key in ('NAZLET_BASALT_PAVEMENT','MENKAURE_FALLEN_GRANITE_CASING','HEG_EARLIER_SETTLEMENT_REMAINS'):
   self.assertEqual(objs[key]['slot'],'destroyed_buried_ambiguous')
   self.assertIsNone(objs[key]['coordinates'])
  self.assertEqual(obs['KHUFU_CAUSEWAY__published_route_bend_north']['value'],32)
  self.assertEqual(obs['NAZLET_SOUTH_MUDBRICK_WALL__possible_width_upper_estimate']['evidence'],'conditional_author_reconstruction')
  self.assertEqual(obs['NAZLET_BASALT_PAVEMENT__reported_level_min']['unit'],'m ASL (source)')
  self.assertTrue(all(r['physical_energy_coupling']=='UNKNOWN' for r in d['relations']))
  self.assertEqual(len(d['research']['concordance']['records']),10)
  self.assertTrue(all(x['runtime_receipt'] is None and x['physical_bridge']=='NOT_ESTABLISHED_ACROSS_DOMAINS' for x in d['research']['concordance']['records']))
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
  self.assertEqual(len(expected),12)
  self.assertTrue(all((o.get('evidence_url') or sm[o['source']]['url']).startswith('https://') for o in obs.values() if o['source'] in expected))
  self.assertEqual(d,json.loads(re.search(r'id="giza-live-registry" type="application/json">\n([\s\S]*?)\n</script>',html)[1]))
  self.assertIn('giza-document-observations',html)
if __name__=='__main__':unittest.main()
