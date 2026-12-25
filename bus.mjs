export const angle=(raw,zero,sign)=>sign*((raw-zero+6144)%4096-2048)*360/4096
// Use the branch centered on the joint's working range, not on the captured endpoint.
export function jointAngle(raw,zero,sign,reference=0){
 const q=reference+angle(raw,zero,sign)
 const center=0
 return q>center+180?q-360:q<center-180?q+360:q
}
