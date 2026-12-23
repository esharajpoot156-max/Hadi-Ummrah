import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

const emptyForm = { fullName: '', username: '', password: '', role: 'agent' };

export default function Staff() {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');

  async function load() {
    const data = await api('/users');
    setUsers(data.users);
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, []);

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function addUser(e) {
    e.preventDefault();
    setError('');
    try {
      await api('/users', 'POST', form);
      setForm(emptyForm);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function toggleActive(user) {
    setError('');
    try {
      await api(`/users/${user._id}`, 'PATCH', { isActive: !user.isActive });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Staff</h1>
          <p className="sub">Team members and access</p>
        </div>
        <div className="tools">
        </div>
      </div>
      <Link to="/leads">Back to Leads</Link>

      <details className="panel">
        <summary>+ Add staff</summary>
      <form onSubmit={addUser}>
        <input name="fullName" placeholder="Full name" value={form.fullName} onChange={change} required />
        <input name="username" placeholder="Username" value={form.username} onChange={change} required />
        <input type="password" name="password" placeholder="Password (min 8)" value={form.password} onChange={change} minLength={8} required />
        <select name="role" value={form.role} onChange={change}>
          <option value="agent">Agent</option>
          <option value="admin">Admin</option>
        </select>
        <button type="submit">Add staff</button>
      </form>
      </details>

      {error && <p>{error}</p>}

      <table>
        <thead>
          <tr><th>Name</th><th>Username</th><th>Role</th><th>Status</th><th>Actions</th></tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u._id}>
              <td>{u.fullName}</td>
              <td>{u.username}</td>
              <td>{u.role}</td>
              <td>{u.isActive ? 'Active' : 'Blocked'}</td>
              <td><button onClick={() => toggleActive(u)}>{u.isActive ? 'Block' : 'Unblock'}</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}