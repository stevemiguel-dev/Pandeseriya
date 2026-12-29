// Illustrated story chapters. Add a chapter: give it a `when` and some pages of [art, text].
const P=(d,f,e='')=>`<path d="${d}" fill="${f}" ${e}/>`;
const C=(x,y,r,f)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const scene=(sky,body)=>`<svg class="scene" viewBox="0 0 320 180" aria-hidden="true" stroke="#4b2e22" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><rect width="320" height="180" fill="${sky}"/>${P('M0 140q80-14 160 0t160-4v44H0z','#9cc46c')}${body}</svg>`;
const person=(x,y,shirt,hair,bun)=>P(`M${x-17} ${y+52}q0-38 17-38t17 38z`,shirt)+C(x,y,14,'#c68a5e')+P(`M${x-14} ${y-2}q2-18 14-17t14 17q-14-9-28 0z`,hair)+(bun?C(x,y-19,7,hair):'')+C(x-5,y+2,1.5,'#4b2e22')+C(x+5,y+2,1.5,'#4b2e22')+P(`M${x-5} ${y+7}q5 4 10 0`,'none');
const hut=(x,y)=>P(`M${x} ${y}h90v55H${x}z`,'#d9ad6c')+P(`M${x-14} ${y+4}l59-48 59 48z`,'#b5834a')+P(`M${x+35} ${y+55}v-32h22v32`,'#7b4b2e')+P(`M${x+8} ${y+14}h18v16H${x+8}z`,'#ffe39a');
const bread=(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})">${P('M-16 6q0-16 16-16T16 6q-16 8-32 0z','#e5a85c')}${P('M-7-4q7 4 14 0','none')}</g>`;
const steam=(x,y)=>`<g class="steam">${P(`M${x} ${y}q-8-10 0-18t0-18M${x+14} ${y}q-8-10 0-18t0-18`,'none','stroke="#fff"')}</g>`;
const book=(x,y)=>P(`M${x} ${y}q25-10 50 0q25-10 50 0v50q-25-10-50 0q-25-10-50 0zM${x+50} ${y}v50`,'#fff8e8')+P(`M${x+10} ${y+13}h28M${x+10} ${y+24}h28M${x+62} ${y+13}h28`,'none')+P(`M${x+66} ${y+22}l8 8-5 6 9 10`,'none','stroke="#c4503c"');

export const CHAPTERS={
  intro:{title:'The key',pages:[
    [scene('#f4c99a',hut(175,85)+person(70,90,'#9dc4a0','#d9d4cf',true)+person(125,96,'#f2b84b','#2c1c14')+C(98,122,6,'#ffd45c')),'“Apo,” Lola said, pressing an old key into your hand, “the kubo is yours now. It leaks a little. So did I, at my age.”'],
    [scene('#6d6a9a',C(270,35,18,'#fff1c0')+P('M90 100h140v55H90z','#c99058')+P('M90 100l-18-20h140l18 20','#dcb06a')+P('M125 98q0-28 30-28t30 28z','#8d9097')+book(150,110)),'In her box: a dented kaldero, a rolled banig, and her recipe notebook. The last page has been torn out. On the stub she wrote, “For when you are ready.”'],
    [scene('#f7d9c0',C(160,140,42,'#ffd45c')+hut(30,95)+person(230,95,'#f2b84b','#2c1c14')+bread(268,130,1.3)+steam(260,115)),'This street used to wake up to the smell of Lola’s pandesal. It has been quiet a long time. “Fine,” you said. “We’ll bring it back with our own two hands.”'],
  ]},
  first:{title:'The street wakes up',when:s=>s.served>=1,pages:[
    [scene('#bfe4ea',hut(20,85)+person(175,95,'#e27d8f','#2f221c',true)+person(240,96,'#f2b84b','#2c1c14')+bread(208,128)),'Aling Nena bites, chews, and goes very quiet. “That’s her pandesal,” she says. “Almost.” By noon the whole street has heard the word “almost.”'],
  ]},
  tin:{title:'A biscuit tin',when:s=>s.stage>=1,pages:[
    [scene('#f4c99a',P('M110 70h100v80H110z','#c3c9cd')+P('M130 95h60v38h-60z','#ffc44d')+bread(148,122,.8)+bread(174,122,.8)+steam(150,65)+person(60,95,'#4f8fc0','#241a16')),'Mang Tonyo hauls a biscuit tin over on his tricycle. “Your lola baked her first hundred in one of these. Don’t tell her I kept it.”'],
  ]},
  page:{title:'Who has the page?',when:s=>s.served>=15,pages:[
    [scene('#cdb8df',person(90,85,'#e9e0c8','#d9d4cf')+book(150,80)),'Lolo Andoy squints at your notebook. “Torn? Ay. Only one person was stubborn enough to keep a page from your lola. They were best friends. Then they were not.”'],
  ]},
  shop:{title:'Panaderya',when:s=>s.stage>=2,pages:[
    [scene('#bfe4ea',P('M60 70h200v85H60z','#f6e3bf')+P('M50 74l20-30h180l20 30z','#c4503c')+P('M100 52h120v18H100z','#fff1cf')+P('M85 95h45v35H85z','#ffe39a')+P('M190 155v-55h40v55','#7b4b2e')+person(155,100,'#f2b84b','#2c1c14')+bread(108,122)),'The signboard goes up. The pugon takes its first fire. Across the street, Lola Pacing stands watching for a long while, then walks home without a word.'],
  ]},
  last:{title:'The last page',when:s=>s.stage>=2&&s.lv>=5,pages:[
    [scene('#f4c99a',person(100,90,'#9dc4a0','#d9d4cf',true)+person(200,96,'#f2b84b','#2c1c14')+P('M135 110h30v36h-30zM141 120h18M141 130h18','#fff8e8')),'Lola Pacing puts a yellowed paper on your counter. “Ensaymada. We fought over who made it better.” Her voice cracks. “I was wrong. I just never told her.”'],
    [scene('#f7d9c0',hut(20,85)+person(175,92,'#9dc4a0','#d9d4cf',true)+person(235,92,'#8fc4d6','#d9d4cf',true)+bread(205,135,1.5)+steam(196,120)),'One morning the jeepney stops outside. Lola steps down, smells the air, and sees who is sitting at your table. “Pacing,” she says. “You’re eating it wrong.”'],
  ]},
};
export const nextChapter=s=>Object.keys(CHAPTERS).find(id=>CHAPTERS[id].when?.(s)&&!s.chapters[id]);
