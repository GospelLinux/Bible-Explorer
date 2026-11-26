// Public, authorized reading links. These open the provider rather than copying text.
export const onlineEditions=[
 {id:'LSB',name:'Legacy Standard Bible',version:3345},
 {id:'NIV',name:'New International Version',version:111},
 {id:'ESV',name:'English Standard Version',version:59},
 {id:'DHH94I',name:'Dios habla hoy (1994)',version:52},
 {id:'RVA2015',name:'Reina Valera Actualizada 2015',version:1782},
 {id:'NVI',name:'Nueva Versión Internacional',version:128}
];
const books='GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV'.split(' ');
export function editionLink(edition,ref){
 const match=onlineEditions.find(item=>item.id===edition);
 if(!match||!Array.isArray(ref)||ref.length<3||!ref.slice(0,3).every(Number.isInteger)||ref[0]<1||ref[0]>66||ref[1]<1||ref[1]>150||ref[2]<1||ref[2]>176)return null;
 return `https://www.bible.com/bible/${match.version}/${books[ref[0]-1]}.${ref[1]}.${ref[2]}`;
}
