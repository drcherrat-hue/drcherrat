import {NextResponse} from 'next/server';
import bcrypt from 'bcryptjs';
import {createSession} from '@/lib/session';
export async function POST(req:Request){
 try{const {username,password}=await req.json();if(!username||!password)return NextResponse.json({error:'أدخل اسم المستخدم وكلمة المرور'},{status:400});
 if(username!==process.env.ADMIN_USERNAME||!process.env.ADMIN_PASSWORD_HASH||!await bcrypt.compare(password,process.env.ADMIN_PASSWORD_HASH))return NextResponse.json({error:'بيانات الدخول غير صحيحة'},{status:401});
 await createSession();return NextResponse.json({ok:true});}catch{return NextResponse.json({error:'تعذر تسجيل الدخول. تحقق من إعدادات الخادم.'},{status:500})}
}
