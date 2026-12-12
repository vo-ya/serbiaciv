// The source linked from each record also identifies the coordinate used.
export const landmarks=[
  ['Belgrade Fortress',20.45028,44.82333,'Fortress','Look down from Kalemegdan to the meeting of the Sava and Danube.'],
  ['Petrovaradin Fortress',19.8625,45.2525,'Fortress','The fortress overlooks the Danube opposite Novi Sad. Its clock tower has a long hour hand.'],
  ['Žiča',20.64574,43.6963,'Monastery','The red church near Kraljevo served as the first seat of the Serbian archbishopric.'],
  ['Lepenski Vir',22.02417,44.56111,'Archaeological site','Trapezoidal house floors and carved stone figures survive from a settlement in the Iron Gates gorge.'],
  ['Niš Fortress',21.8954,43.3259,'Fortress','The walls of this Ottoman fortress stand on the north bank of the Nišava.'],
  ['Golubac Fortress',21.67848,44.66119,'Fortress','Towers climb the hillside where the Danube enters the Iron Gates.']
].map(([name,lon,lat,tag,description])=>({name,lon,lat,tag,description,kind:'wonder',designation:'landmark',
  url:'https://en.wikipedia.org/wiki/'+encodeURIComponent(name.replaceAll(' ','_'))}));
