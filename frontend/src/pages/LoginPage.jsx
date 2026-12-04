import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import { ArchitecturalMotif, ClioMonogram } from '../components/Brand';
import { Button, Field, Input } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import toast from 'react-hot-toast';

const DEMO_ACCOUNTS = [
  { role: 'Administrator', email: 'admin@trophe.edu', password: 'admin123' },
  { role: 'Faculty', email: 'maria.santos@trophe.edu', password: 'faculty123' },
  { role: 'Student', email: 'juan.delacruz@trophe.edu', password: 'student123' },
];

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [demoOpen, setDemoOpen] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/auth/login', { email, password });
      login(data);
      toast.success('Login successful!');
      if (data.role === 'admin') navigate('/admin');
      else if (data.role === 'faculty') navigate('/faculty');
      else navigate('/student');
    } catch (error) {
      const msg = error.response?.data?.message || 'Invalid email or password';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (account) => {
    setEmail(account.email);
    setPassword(account.password);
    setError('');
  };

  return (
    <div className="min-h-screen bg-limestone lg:grid lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-charcoal px-12 py-12 lg:flex lg:flex-col lg:justify-between">
        <ArchitecturalMotif className="pointer-events-none absolute inset-y-0 right-0 h-full w-[68%]" />

        <div className="relative">
          <div className="flex items-center gap-3">
            <ClioMonogram size={40} tone="light" />
            <span className="font-display text-2xl leading-none tracking-[0.16em] text-limestone">
              CLIO
            </span>
          </div>
        </div>

        <div className="relative max-w-md">
          <span className="block h-px w-14 bg-bronze" />
          <h2 className="mt-6 font-display text-5xl leading-[1.08] text-limestone">
            Knowledge,
            <br />
            organized.
          </h2>
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-limestone/65">
            An academic workspace designed to bring your institution together.
          </p>
        </div>

        <div className="relative flex items-center justify-between text-[11px] uppercase tracking-[0.18em] text-limestone/40">
          <span>Academic Management System</span>
          <span className="text-bronze">Est. MMXXV</span>
        </div>
      </aside>

      <main className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-8 lg:min-h-0 lg:py-12">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-md"
        >
          <div className="mb-7 flex items-center gap-2.5 lg:hidden">
            <ClioMonogram size={30} />
            <span className="font-display text-xl leading-none tracking-[0.16em] text-charcoal">
              CLIO
            </span>
            <span className="ml-auto text-[10px] font-semibold uppercase tracking-[0.16em] text-stone">
              Academic Management System
            </span>
          </div>

          <div className="surface p-7 sm:p-9">
            <header>
              <h1 className="font-display text-3xl leading-tight tracking-tight text-charcoal">
                Welcome back.
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-stone">
                Enter your institutional credentials to continue to your workspace.
              </p>
            </header>

            <form onSubmit={handleSubmit} className="mt-7 space-y-5">
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  role="alert"
                  className="flex items-start gap-2.5 rounded-md border border-terracotta/50 bg-terracotta/25 px-3.5 py-3 text-sm text-terracotta-ink"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </motion.div>
              )}

              <Field label="Email address" htmlFor="email" required>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone" />
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setError('');
                    }}
                    className="pl-9"
                    placeholder="name@institution.edu"
                    required
                  />
                </div>
              </Field>

              <Field label="Password" htmlFor="password" required>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone" />
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError('');
                    }}
                    className="pl-9 pr-10"
                    placeholder="••••••••"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-stone transition-colors hover:bg-limestone hover:text-charcoal"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </Field>

              <Button
                type="submit"
                variant="primary"
                className="w-full"
                loading={loading}
              >
                {loading ? 'Signing in…' : 'Sign in'}
              </Button>
            </form>

            <div className="mt-7 border-t border-line pt-5 text-center">
              <button
                type="button"
                onClick={() => setDemoOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-stone/70 transition-colors hover:text-stone"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Demo access
              </button>

              {demoOpen && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <div className="mt-3 space-y-1 rounded-md border border-line bg-limestone/60 p-3 text-left">
                    <p className="px-1 pb-1 text-[10px] uppercase tracking-[0.14em] text-stone/70">
                      Select an account to autofill
                    </p>
                    {DEMO_ACCOUNTS.map((account) => (
                      <button
                        key={account.email}
                        type="button"
                        onClick={() => fillDemo(account)}
                        className="w-full rounded-md px-2 py-2 text-left transition-colors hover:bg-white"
                      >
                        <span className="block text-xs font-semibold text-charcoal">
                          {account.role}
                        </span>
                        <span className="block font-mono text-[11px] text-stone">
                          {account.email} · {account.password}
                        </span>
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}

              <p className="mt-4 text-xs leading-relaxed text-stone/70">
                Access is restricted to members of the institution. Contact your administrator
                if you need an account.
              </p>
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
