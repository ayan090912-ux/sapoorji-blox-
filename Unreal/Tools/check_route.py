"""Confirm each kiosk, stock and GT bodies, options, real movement and clean exit."""
import re,sys
from pathlib import Path
log=Path(sys.argv[1]).read_text(errors='replace')
def require(ok,label):
    if not ok:raise SystemExit('Check failed for '+label)
require('NEW TOWN garage 1 wheels 4 painted 24' in log,'garage')
require('TOWN foot traffic 13' in log,'pedestrians')
require('TOWN ready | homes 782 | Chaos car 1' in log,'district')
require(re.findall(r'TEA order (\d) of 5',log)==list('12345'),'route order')
require(all('LOCAL test '+k in log and 'Tracing Screenshot "'+k+'"' in log for k in
    'Cgate Settings Sweets Grocery Plaza Milk Tapri Jgate Delivery Coupe Drive SecondCar Spriha Waterfront Sunset'.split()),'viewport')
require('Gate' in log and 'Drive sports car' in log and 'R  Sprint' in log,'interactions')
require(not re.search(r'Fatal error|Script Runtime Error|: Error:|Ensure condition failed',log),'runtime')
require('LogExit: Exiting.' in log,'exit')
walk=re.search(r'LOCAL walk ([0-9.]+)m',log)
require(walk and float(walk.group(1))>.75,'W movement')
print('All five stops, 15 frames, walking, character controls and garage checked')
