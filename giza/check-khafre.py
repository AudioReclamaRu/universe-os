"""Registry/HTML consistency and evidence gates for the Khafre comparison."""
import json,re,unittest
from pathlib import Path
D=Path(__file__).parent
d=json.loads((D/'registry.json').read_text())
html=(D/'index.html').read_text()
class Check(unittest.TestCase):
 def test_readback(self):
  self.assertEqual(d,json.loads(re.search(r'id="giza-live-registry" type="application/json">\n([\s\S]*?)\n</script>',html)[1]))
 def test_khafre_objects(self):
  records=[x for x in d['objects'] if x['source']=='PETRIE_1883_KHAFRE_IX']
  self.assertEqual(len(records),5)
  self.assertTrue(all(x['coordinates'] is None and x['datum'] is None for x in records))
  self.assertFalse(any(x['object'] in {o['id'] for o in records} for x in d['points']))
 def test_walls_and_passages(self):
  rows={o['id']:o for o in d['observations']}
  for key,val in {'north_wall':557.9,'south_wall':557.4,'east_wall':195.8,'west_wall':195.9,'wall_height_nw':206.4}.items():
   self.assertEqual(rows['PETRIE75_KHAFRE_'+key]['value'],val)
  self.assertEqual(rows['PETRIE73_KHAFRE_height']['uncertainty']['plus'],.03)
  self.assertNotIn(' d="', re.search(r'<svg[^>]*id="giza-khafre-profile"[^>]*>',html)[0])
 def test_gate(self):
  relations=[r for r in d['relations'] if r['source']=='PETRIE_1883_KHAFRE_IX']
  self.assertEqual(len(relations),5)
  self.assertTrue(all(r['physical_energy_coupling']=='UNKNOWN' for r in relations))
  c=d['khafre_comparison']
  self.assertIsNone(c['gpmp_transform'])
  self.assertIsNone(c['lower_chamber_height_m'])
  self.assertNotIn('ridge_height',c)
if __name__=='__main__':unittest.main()
