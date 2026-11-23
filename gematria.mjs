// Standard Hebrew mispar hechrechi and Greek alphabetic isopsephy.
const hebrew=Object.freeze({'א':1,'ב':2,'ג':3,'ד':4,'ה':5,'ו':6,'ז':7,'ח':8,'ט':9,'י':10,'כ':20,'ך':20,'ל':30,'מ':40,'ם':40,'נ':50,'ן':50,'ס':60,'ע':70,'פ':80,'ף':80,'צ':90,'ץ':90,'ק':100,'ר':200,'ש':300,'ת':400});
const greek=Object.freeze({'α':1,'β':2,'γ':3,'δ':4,'ε':5,'ϛ':6,'ϝ':6,'ζ':7,'η':8,'θ':9,'ι':10,'κ':20,'λ':30,'μ':40,'ν':50,'ξ':60,'ο':70,'π':80,'ϟ':90,'ϙ':90,'ρ':100,'σ':200,'ς':200,'ϲ':200,'τ':300,'υ':400,'φ':500,'χ':600,'ψ':700,'ω':800,'ϡ':900});
export function calculateGematria(input,language){
 if(!['he','el'].includes(language))throw new Error('Unsupported alphabet');
 const values=language==='he'?hebrew:greek,letters=[];let total=0;
 for(const char of String(input).normalize('NFD').toLowerCase())if(Object.hasOwn(values,char)){letters.push({letter:char,value:values[char]});total+=values[char]}
 return {language,total,letters};
}
