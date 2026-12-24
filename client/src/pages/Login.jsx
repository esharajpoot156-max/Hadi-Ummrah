import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, User, Lock, Eye, EyeOff } from 'lucide-react';
import { api } from '../api';
import './Login.css';

export default function Login() {
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const data = await api('/auth/login', 'POST', { login, password });
      localStorage.setItem('token', data.token);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="login">
      <h1>Hadi Umrah<br /><span>Group.</span></h1>

      {/* key restarts the shake animation when the error changes */}
      <form key={error} className={error ? 'panel-soft shake' : 'panel-soft'} onSubmit={handleSubmit}>
        <div className={busy ? 'ring busy' : 'ring'}>
          <img src={`${import.meta.env.BASE_URL}logo.jpg`} alt="" />
        </div>

        <h2>Welcome back</h2>
        <p>Sign in to your space</p>

        <label className="field">
          <User size={18} />
          <input placeholder="Username or email" value={login} onChange={(e) => setLogin(e.target.value)} required autoFocus />
        </label>

        <label className="field">
          <Lock size={18} />
          <input type={show ? 'text' : 'password'} placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button type="button" className="eye" onClick={() => setShow(!show)} title="Show password">
            {show ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        </label>

        {error && <div className="error">{error}</div>}

        <button type="submit" className="go" disabled={busy} title="Login">
          <ArrowRight size={22} />
        </button>
      </form>
    </div>
  );
}