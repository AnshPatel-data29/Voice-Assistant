let store = {}, userId = null, queue = Promise.resolve();
const db = SUPABASE_URL.startsWith('https') ? supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;
const msg = t => { $('msg').textContent = t };

// These replace the browser-only load/save in app.js
load = (k, d) => store[k] ?? d;
save = (k, v) => {
  store[k] = v;
  queue = queue.then(async () => {
    const { error } = await db.from('user_data').upsert({ user_id: userId, data: store });
    if (error) bubble('Could not save: ' + error.message);
  });
};

async function enter(user) {
  const { data, error } = await db.from('user_data').select('data').eq('user_id', user.id).maybeSingle();
  if (error) return msg('Could not load your data: ' + error.message);   // never overwrite on a failed load
  userId = user.id; store = data?.data ?? {};
  $('login').hidden = true; $('out').hidden = false;
}

async function auth(create) {
  if (!db) return msg('Add your Supabase details in config.js first.');
  const email = $('email').value.trim(), password = $('pass').value;
  if (!/^\S+@\S+\.\S+$/.test(email)) return msg('Enter a valid email.');
  if (create && !/^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(password)) return msg('Password needs 8+ characters with a letter and a number.');
  if (!password) return msg('Enter your password.');
  msg('Please wait...');
  const { data, error } = create ? await db.auth.signUp({ email, password })
                                 : await db.auth.signInWithPassword({ email, password });
  if (error) return msg(error.message);
  if (!data.session) return msg('Check your email to confirm, then sign in.');
  $('pass').value = ''; msg(''); enter(data.user);
}

$('lf').onsubmit = e => { e.preventDefault(); auth(false) };
$('new').onclick = () => auth(true);
$('out').onclick = async () => { await queue; await db.auth.signOut(); location.reload() };
db?.auth.getSession().then(({ data }) => data.session && enter(data.session.user));
