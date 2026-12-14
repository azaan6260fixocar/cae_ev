import express from 'express';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json());

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '';
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

const supabaseAdmin = supabaseUrl && serviceRoleKey ? createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false }
}) : null;

// Server-side endpoint to create users using service role key (Admin action)
app.post('/api/admin/users', async (req, res) => {
  try {
    const { email, password, full_name, role, branch_code, phone } = req.body;
    
    if (!email || !password || !full_name || !role) {
      return res.status(400).json({ error: 'Missing required fields (email, password, full_name, role)' });
    }

    if (!supabaseAdmin) {
      // Demo mode fallback response
      return res.json({
        success: true,
        message: 'Demo mode: User created successfully',
        user: { id: 'usr_' + Date.now(), email, full_name, role, branch_code, phone, is_active: true }
      });
    }

    // Create user in Supabase Auth
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name, role }
    });

    if (authError) {
      return res.status(400).json({ error: authError.message });
    }

    const userId = authData.user.id;

    // Insert user profile
    const { error: profileError } = await supabaseAdmin
      .from('user_profiles')
      .upsert({
        id: userId,
        full_name,
        email,
        phone: phone || null,
        role,
        branch_code: branch_code || null,
        is_active: true,
        updated_at: new Date().toISOString()
      });

    if (profileError) {
      return res.status(400).json({ error: profileError.message });
    }

    return res.json({ success: true, userId });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

const PORT = process.env.PORT || 3000;

if (process.env.NODE_ENV !== 'production' || process.env.RUN_EXPRESS === 'true') {
  app.listen(PORT, () => {
    console.log(`CAE Express server running on port ${PORT}`);
  });
}

export default app;
