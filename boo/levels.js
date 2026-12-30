/* Every level in one place. walls: between rooms side by side, '.' open, '|' wall, 'D' her door. ladders: '#' under a room.
   lit: rooms with a ceiling lamp. route: the rooms she walks, round and round. par: shortest answer, proved by the solver. */
var LEVELS=[null,
{par:5,w:3,h:2,walls:['..','..'],ladders:['--#'],lit:[0,1,2,3],want:['cup'],route:[3,4,5,2,5,4],first:2,items:[['cup',2]],ghost:0,deco:['books','kitchen','plant','clock','sofa','bed']},
{par:9,w:3,h:2,walls:['..','..'],ladders:['#--'],lit:[0,2,3,4,5],want:['cup'],route:[0,1,2,1],first:2,items:[['cup',5]],ghost:1,deco:['bath','mirror','bed','books','sofa','kitchen']},
{par:12,w:4,h:2,walls:['...','.|.'],ladders:['##-#'],lit:[0,1,2,3,6],want:['cup'],route:[2,1,5,4,0,4,5,1],first:1,items:[['cup',7]],ghost:2,deco:['bed','mirror','bath','books','sofa','clock','piano','kitchen']},
{par:13,w:4,h:2,walls:['...','.|.'],ladders:['-##-'],lit:[0,1,2,3,7],want:['cup'],route:[4,5,1,0,1,5],first:1,items:[['cup',3],['lamp',5]],ghost:0,deco:['bath','plant','books','kitchen','bed','clock','sofa','piano']},
{par:14,w:4,h:2,walls:['..|','...'],ladders:['#--#'],lit:[1,4,5,7],want:['cup'],route:[0,1,2,1],first:3,items:[['cup',3],['lamp',0],['duck',2]],ghost:5,deco:['bed','mirror','kitchen','books','sofa','bath','clock','plant']},
{par:16,w:4,h:3,walls:['D..','..D','..|'],ladders:['--#-','#--#'],lit:[0,1,3,5,6],want:['cup'],route:[7,6,2,1,0,1,2,6],first:6,items:[['cup',10],['lamp',2]],ghost:11,deco:['attic','books','bed','mirror','kitchen','sofa','plant','clock','bath','piano','attic','plant']},
{par:18,w:4,h:3,walls:['...','..|','...'],ladders:['#---','-#-#'],lit:[0,3,4,5,6,9,11],want:['cup'],route:[6,5,4,0,4,5],first:0,items:[['cup',7],['radio',0]],ghost:10,deco:['attic','bed','books','mirror','kitchen','clock','sofa','plant','bath','piano','plant','attic']},
{par:20,w:4,h:3,walls:['...','.|.','...'],ladders:['-#--','#--#'],lit:[1,2,6,8],want:['cup','duck'],route:[9,10,11,7,6,7,11,10],first:3,items:[['cup',1],['duck',2],['lamp',5]],ghost:11,deco:['attic','kitchen','bath','mirror','books','clock','piano','bed','plant','sofa','books','plant']},
{par:25,w:4,h:3,walls:['...','.|.','.D.'],ladders:['#---','-##-'],lit:[1,2,3,6,7,9,10],want:['cup','duck'],route:[1,2,3,2],first:1,items:[['cup',3],['duck',2],['radio',6],['lamp',5]],ghost:0,deco:['bed','mirror','kitchen','attic','sofa','books','clock','plant','plant','bath','piano','books']},
{par:17,w:4,h:3,walls:['...','...','.D.'],ladders:['#---','-##-'],lit:[],want:['cup'],love:1,route:[8,9,10,11,10,9],first:5,items:[['cup',0],['lamp',7]],ghost:10,deco:['kitchen','mirror','bed','attic','clock','sofa','books','piano','plant','bath','sofa','books']}
];
if(typeof module!=='undefined')module.exports=LEVELS;
