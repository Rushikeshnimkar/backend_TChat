import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

// GET: Fetch last 50 messages
export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '50');

    // If credentials aren't set, return mock data to prevent crash
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
        return NextResponse.json([
            { id: 1, user: 'System', text: 'Supabase not connected. Please set .env.local', timestamp: Date.now() }
        ]);
    }

    const { data, error } = await supabase
        .from('messages')
        .select('*')
        .order('timestamp', { ascending: false }) // Get latest
        .limit(limit);

    if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Reverse to show oldest first in chat flow if needed, but usually chat needs latest at bottom.
    // The CLI app might handle rendering order. Let's return as is (latest first) or reverse it here.
    // Standard is usually returning chronological order for chat logs.
    return NextResponse.json(data ? data.reverse() : []);
}

// POST: Send a new message
export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { user, text, timestamp } = body;

        // Validation
        if (!user || !text) {
            return NextResponse.json({ error: 'Missing user or text' }, { status: 400 });
        }

        if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
            return NextResponse.json({ success: true, warning: 'Mock mode: Supabase not connected' });
        }

        const { error } = await supabase
            .from('messages')
            .insert([{ user, text, timestamp: timestamp || Date.now() }]);

        if (error) {
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        return NextResponse.json({ success: true });
    } catch (err) {
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
