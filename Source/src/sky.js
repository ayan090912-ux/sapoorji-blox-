// Solar elevation estimate for New Town, not the player's device location.
// Equations: NOAA GML, https://gml.noaa.gov/grad/solcalc/solareqns.PDF
export function skyAt(instant=Date.now()){
 const date=new Date(+instant+330*60000),year=date.getUTCFullYear();
 const start=Date.UTC(year,0,1),end=Date.UTC(year+1,0,1);
 const minutes=date.getUTCHours()*60+date.getUTCMinutes(),deg=Math.PI/180;
 const angle=2*Math.PI*(+date-start-43200000)/(end-start);
 const c=k=>Math.cos(k*angle),s=k=>Math.sin(k*angle);
 const correction=229.18*(.000075+.001868*c(1)-.032077*s(1)-.014615*c(2)-.040849*s(2));
 const dec=.006918-.399912*c(1)+.070257*s(1)-.006758*c(2)+.000907*s(2)-.002697*c(3)+.00148*s(3);
 const lat=22.57*deg,ha=((minutes+correction+4*88.48-330)/4-180)*deg;
 const altitude=Math.asin(Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(ha))/deg;
 return {time:date.toISOString().slice(11,16),phase:altitude<-.833?'night':altitude<7?'evening':'day',altitude};
}
