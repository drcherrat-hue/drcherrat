
import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/supabase';

const defaultHours: any = {
  0: [],
  1: [['09:00', '13:00'], ['14:00', '19:00']],
  2: [['09:00', '13:00'], ['14:00', '19:00']],
  3: [['09:00', '13:00'], ['14:00', '19:00']],
  4: [['09:00', '13:00'], ['14:00', '19:00']],
  5: [['09:00', '13:00'], ['14:00', '19:00']],
  6: [['09:00', '13:00']]
};

function openAt(
  date: string,
  time: string,
  hours: any,
  holidays: string[]
) {
  const d = new Date(`${date}T12:00:00`);
  const dow = d.getDay();
  const key = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][dow];

  if (holidays.includes(date)) return false;

  const v = hours?.[key];

  const ranges =
    Array.isArray(v) && v.length === 4
      ? [[v[0], v[1]], [v[2], v[3]]]
      : Array.isArray(v) && v.length && Array.isArray(v[0])
        ? v
        : defaultHours[dow];

  return ranges.some(([a, b]: string[]) => time >= a && time < b);
}

export async function GET(req: Request) {
  const date = new URL(req.url).searchParams.get('date');

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json(
      { error: 'تاريخ غير صالح' },
      { status: 400 }
    );
  }

  try {
    const { data, error } = await adminDb()
      .from('appointments')
      .select('appointment_time')
      .eq('appointment_date', date)
      .neq('status', 'cancelled');

    if (error) throw error;

    return NextResponse.json({
      booked: (data || []).map(x =>
        String(x.appointment_time).slice(0, 5)
      )
    });
  } catch (error) {
    console.error('Appointment GET error:', error);

    return NextResponse.json(
      { error: 'تعذر جلب المواعيد' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const b = await req.json();

    const required = [
      'first_name',
      'last_name',
      'phone',
      'address',
      'problem',
      'appointment_date',
      'appointment_time'
    ];

    if (required.some(k => !String(b[k] || '').trim())) {
      return NextResponse.json(
        { error: 'يرجى إكمال المعلومات المطلوبة' },
        { status: 400 }
      );
    }

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(b.appointment_date) ||
      !/^([01]\d|2[0-3]):(00|30)$/.test(b.appointment_time)
    ) {
      return NextResponse.json(
        { error: 'تاريخ أو توقيت غير صالح' },
        { status: 400 }
      );
    }

    if (
      b.appointment_date <
      new Date().toLocaleDateString('en-CA', {
        timeZone: 'Africa/Casablanca'
      })
    ) {
      return NextResponse.json(
        { error: 'لا يمكن اختيار تاريخ مضى' },
        { status: 400 }
      );
    }

    const db = adminDb();

    const { data: cfg, error: settingsError } = await db
      .from('site_settings')
      .select('value')
      .eq('id', 'main')
      .maybeSingle();

    if (settingsError) throw settingsError;

    const settings = cfg?.value || {};

    if (
      !openAt(
        b.appointment_date,
        b.appointment_time,
        settings.hours,
        settings.holidays || []
      )
    ) {
      return NextResponse.json(
        { error: 'هذا التوقيت خارج ساعات العمل أو يوم عطلة' },
        { status: 400 }
      );
    }

    const { data, error } = await db
      .from('appointments')
      .insert({
        first_name: String(b.first_name).slice(0, 100),
        last_name: String(b.last_name).slice(0, 100),
        phone: String(b.phone).slice(0, 40),
        address: String(b.address).slice(0, 300),
        email: b.email ? String(b.email).slice(0, 150) : null,
        problem: String(b.problem).slice(0, 500),
        patient_note: b.notes ? String(b.notes).slice(0, 1000) : null,
        appointment_date: b.appointment_date,
        appointment_time: b.appointment_time,
        status: 'pending'
      })
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json(
          { error: 'هذا الموعد محجوز بالفعل. اختر توقيتاً آخر.' },
          { status: 409 }
        );
      }

      throw error;
    }

    const wa = String(
      settings.whatsapp || process.env.NEXT_PUBLIC_WHATSAPP || ''
    ).replace(/\D/g, '');

    const message = `طلب موعد جديد
الاسم: ${b.first_name} ${b.last_name}
الهاتف: ${b.phone}
العنوان: ${b.address}
البريد: ${b.email || 'غير متوفر'}
المشكلة: ${b.problem}
التاريخ: ${b.appointment_date}
الساعة: ${b.appointment_time}
ملاحظة: ${b.notes || 'لا توجد'}`;

    return NextResponse.json({
      ok: true,
      id: data.id,
      whatsapp: wa
        ? `https://wa.me/${wa}?text=${encodeURIComponent(message)}`
        : null
    });

  } catch (error) {
    console.error('Appointment POST error:', error);

    return NextResponse.json(
      { error: 'تعذر إرسال الطلب. تحقق من إعداد قاعدة البيانات.' },
      { status: 500 }
    );
  }
}
