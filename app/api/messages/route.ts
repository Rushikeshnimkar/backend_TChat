import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase';

// GET: Fetch last 50 messages
export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '50');

    // Check if credentials are configured
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
        return NextResponse.json([
            { id: 1, user: 'System', text: 'Supabase not connected. Please set environment variables.', timestamp: Date.now() }
        ]);
    }

    try {
        const supabase = await createClient();

        const { data, error } = await supabase
            .from('messages')
            .select('*')
            .order('timestamp', { ascending: false })
            .limit(limit);

        if (error) {
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        // Return in chronological order (oldest first for chat)
        return NextResponse.json(data ? data.reverse() : []);
    } catch (err) {
        return NextResponse.json({ error: 'Failed to connect to database' }, { status: 500 });
    }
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

        if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
            return NextResponse.json({ success: true, warning: 'Mock mode: Supabase not connected' });
        }

        const supabase = await createClient();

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
