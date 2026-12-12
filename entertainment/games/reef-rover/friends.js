// Neighbours walk in single file along the unobstructed hall at z=2.8.
// The daily clock determines their pose, including after reloading a save.
export function outing(hours,days){
 const night=hours>=19;
 const minutes=(hours%1)*60;
 const hour=Math.floor(hours),left=(hour+days)%2===1;
 const local=minutes-12;
 const progress=night||hours<8?0:Math.max(0,Math.min(1,local/5,(25-local)/5));
 const shift=progress*(left?-7.07:5.77);
 const speaker=local>=6&&local<16?Math.floor((local-6)/5):-1;
 const topic=(days*3+Math.floor(hour/2))%5;
 return {night,progress,shift,speaker:progress===1?speaker:-1,topic,left};
}
const chat=[
 ['Did you spot the tiny blue fish?','I counted a whole school!'],
 ['Which fish gets the best view?','The one by the window!'],
 ['Look, they’re swimming in pairs.','Like us on our walks.'],
 ['I think that fish winked!','I’ll wink back.'],
 ['Our tank needs a castle.','With a little drawbridge!'],
 ['Want to race down to the dock?','After I put these tools away!'],
 ['I found a map in the workshop.','Does it show any caves?'],
 ['Is the sub ready to go?','I polished every porthole!'],
 ['What’s that on the shelf?','A compass from an old wreck.'],
 ['Let’s make a kite!','I’ll find some string.']
];
export function chatter(pose){
 if(pose.speaker<0)return '';
 return chat[pose.topic+(pose.left?0:5)][pose.speaker];
}
const pairs=[
 ['Did you see the light on the lighthouse?','I can see it all the way from the balcony.'],
 ['I’m looking for a shell shaped like a heart.','I’ll check the sand near the grill.'],
 ['Which fish would you bring home?','A little angelfish. I love those fins!'],
 ['Let’s draw a map of the caves.','I’ll mark the treasure chests in gold.'],
 ['I saved us a seat by the window.','Perfect! The gulls are diving for lunch.'],
 ['That red car is sparkling today.','I washed it before breakfast!'],
 ['Can sharks really play?','Try taking the hoop out of your bag.'],
 ['Where should we go tomorrow?','Somewhere with coral the color of sunset.'],
 ['Can you hear the waves from upstairs?','Yes. They help me fall asleep.'],
 ['The fish are following each other in a circle.','Maybe they’re practicing for a race!'],
 ['What smells so good out on the dock?','Grilled fish with a squeeze of lemon.'],
 ['I saw something shining near the wreck.','Grab the sonar. Let’s go look!'],
 ['The water looks like glass this morning.','I want to see our reflections from the sub.'],
 ['Want to play a song in the music room?','Sure! I’ll tap out the rhythm.'],
 ['There’s a tiny crab under the pier.','Let’s give it a name. How about Buttons?'],
 ['What would you call our next submarine?','The Sea Pickle! We could paint it green.']
];
// Each conversation has two player choices with distinct follow-ups.
const answers=[
 ['It flashes twice, then waits. I count along when I can’t sleep.','Can we race the light in our subs?','Only if I get a head start!'],
 ['I’ll meet you there. I have a whole pocket full of shells to trade.','What will you do with it?','Make a little necklace for the seagull on our roof.'],
 ['We could call it Sunny. Save it a spot by the coral!','How about a friendly shark?','Yes! We could teach it to swim through a hoop.'],
 ['Then I’ll draw a star wherever we see a rare fish.','I’ll draw all the crystals.','Use the blue pencil. It makes them look like they glow!'],
 ['There goes one with a whole fish in its beak!','Let’s watch the waves.','Pick a wave and see how far up the sand it gets.'],
 ['I knew it! I can see my face in the door.','Want a lift to the marina?','Sure! Pick Ride in my car in the Crew menu.'],
 ['I bet they can go through two rings in a row.','Let’s try the beach ball.','I’ll keep score. One point for every nose bump!'],
 ['Let’s pack the camera and find the brightest coral.','I want to circle a mountain.','Head straight out from the reef. Watch for Circle peak.'],
 ['Me too. Sometimes I dream my bed is a boat.','The gulls are louder!','I think they’re asking for breakfast.'],
 ['I’ll wave a flag at the finish line.','Maybe one of them is lost.','Let’s swim with them until they find the reef.'],
 ['I’ll get the plates. Save me a crispy piece!','I’m still picking a recipe.','Try the fish tacos. I like mine with extra crunch.'],
 ['I’ll keep an eye on the depth while you steer.','Maybe it’s a silver fish.','If it blinks, we’ll know!'],
 ['Let’s make the biggest bubble trail we can.','Perfect weather for a picnic.','Let’s stop at Coral Market for some fruit.'],
 ['One, two, three… now the seagull gets a solo!','I’d rather sing on the dock.','Great. The waves can be our drums.'],
 ['Buttons it is. Look at those tiny claws!','I vote for Captain Clacks.','A fine name for the smallest captain on the island.'],
 ['I’ll paint a pickle on the tail, too.','The Blueberry.','Let’s find some blue paint and make it official.']
];
export function pilotName(text){
 return String(text??'').replace(/[^\p{L}\p{M}\p{N} ’'-]/gu,'').trim().replace(/ +/g,' ').slice(0,16)||'Alex';
}
function answer(s,line){
 return line.replace(/[.!?]/,mark=>', '+pilotName(s.playerName)+mark);
}
export function conversation(s,who){
 const i=s.conversations||0;
 const n=i%pairs.length,[question,first]=pairs[n],[reply,second,other]=answers[n];
 s.conversations=i+1;s.bonds[who]++;
 const name=pilotName(s.playerName);
 const greeting=who?['Hey, '+name+'! ',name+'! ','Guess what, '+name+'? ']:['Hi, '+name+'! ','Oh, '+name+'! ','Hey there, '+name+'! '];
 return {who,opening:greeting[i%3]+question,choices:[[first,answer(s,reply)],[second,answer(s,other)]]};
}
export function afterDinner(s){
 return [
  'Nia · “That was delicious!”</p><p>Kai · “I’ll take care of the dishes.”',
  'Kai · “Best dinner yet!”</p><p>Nia · “Next time I’ll make lemonade.”',
  'Nia · “Let’s eat outside tomorrow.”</p><p>Kai · “I’ll set the table by the sea.”',
  'Kai · “Can I have the recipe?”</p><p>Nia · “I wrote it down for us!”'
 ][(s.meals-1)%4];
}

export const companions=[
 {name:'Nia',color:0x07c6e2,car:0x00bebf,skin:0x965238,hair:0x341d18,shirt:0x068b91,paint:'Turquoise'},
 {name:'Kai',color:0xfc5a5f,car:0xffb201,skin:0xd3915e,hair:0x221e22,shirt:0xef633f,paint:'Coral red'}
];
function toggle(list,i){
 if(list.includes(i)){list.splice(list.indexOf(i),1);return false}
 list.push(i);return true;
}
export function invite(s,i){
 if(!s.home||s.trip||s.hours>=19||!companions[i])return;
 const {name}=companions[i];
 if(!toggle(s.crew,i))return name+' · “'+answer(s,'I’ll stay here and see you after the dive.')+'”';
 return name+' · “'+answer(s,i?'Count me in! I’ll bring my flippers.':'Yes! Let’s look for a coral garden.')+'”';
}
export function crewAction(s,i,action){
 if(!s.crew.includes(i))return;
 if(action==='own')toggle(s.ownSubs,i);
 if(action==='ride'&&s.home)toggle(s.riding,i);
 if(action==='swim'&&!s.home)toggle(s.swimming,i);
}
export function inviteToBBQ(s,i){
 if(!s.home||s.trip||s.hours>=19)return '';
 const reply=[];
 for(const k of i===2?[0,1]:[i]){
  if(!companions[k]||s.guests.includes(k))continue;
  s.guests.push(k);
  reply.push(companions[k].name+' · “'+answer(s,k?'I’ll bring plates to the dock!':'Yes! I’ll bring the lemons.')+'”');
 }
 return reply.join(' ');
}
