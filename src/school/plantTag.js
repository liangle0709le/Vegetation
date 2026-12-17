// Blank is the original specimen in a bed, including all pre-tag journals.
// Append only non-default tags to preserve existing citation signatures.
export const tag=f=>f.plantTag||'';
export const identity=f=>tag(f)?[tag(f)]:[];
export const tagLabel=f=>tag(f)?'新株 '+tag(f)+' 号':'原株';
export const tagSuffix=f=>tag(f)?' · '+tagLabel(f):'';
export const samePlant=(a,b)=>a.id===b.id&&tag(a)===tag(b);
