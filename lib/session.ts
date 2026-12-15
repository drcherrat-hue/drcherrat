import {SignJWT,jwtVerify} from 'jose';
import {cookies} from 'next/headers';
const key=()=>new TextEncoder().encode(process.env.SESSION_SECRET||'');
export async function createSession(){
 if(!process.env.SESSION_SECRET||process.env.SESSION_SECRET.length<32) throw new Error('SESSION_SECRET must be at least 32 characters');
 const token=await new SignJWT({role:'admin'}).setProtectedHeader({alg:'HS256'}).setIssuedAt().setExpirationTime('8h').sign(key());
 const jar=await cookies(); jar.set('clinic_admin',token,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',path:'/',maxAge:8*60*60});
}
export async function isAdmin(){
 try{const token=(await cookies()).get('clinic_admin')?.value;if(!token)return false;const {payload}=await jwtVerify(token,key());return payload.role==='admin'}catch{return false}
}
export async function clearSession(){(await cookies()).delete('clinic_admin')}
