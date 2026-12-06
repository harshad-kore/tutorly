import { useStore } from '../store/useStore';
import { useAuth } from '../hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { pct, today, statusColor, gradeFromPct } from '../utils/helpers';
import {
  Users,
  CalendarCheck,
  ClipboardList,
  MessageSquare,
  BookOpen,
  TrendingUp,
  ArrowRight,
  GraduationCap,
} from 'lucide-react';

export default function Dashboard() {
  const { students, attendance, marksheets, feedback, materials, appUsers } = useStore();
  const { user, isAdmin, isStudent, isParent } = useAuth();
  const nav = useNavigate();
  const t = today();

  const todayAtt = attendance.filter((a) => a.date === t);
  const presentToday = todayAtt.filter((a) => a.status === 'present').length;
  const openConcerns = feedback.filter((f) => f.status === 'open').length;
  const pendingApprovals = appUsers.filter((u) => u.approvalStatus === 'pending').length;
  const avgScore =
    marksheets.length > 0
      ? Math.round(marksheets.reduce((s, m) => s + pct(m.obtainedMarks, m.totalMarks), 0) / marksheets.length)
      : 0;

  /* ── Admin dashboard ── */
  if (isAdmin) {
    const stats = [
      { label: 'Students',      value: students.length, Icon: Users,         color: 'bg-brand-100 text-brand-700',     to: '/students' },
      { label: 'Present Today', value: presentToday,    Icon: CalendarCheck, color: 'bg-emerald-100 text-emerald-700', to: '/attendance' },
      { label: 'Avg Score',     value: `${avgScore}%`,  Icon: TrendingUp,    color: 'bg-amber-100 text-amber-700',     to: '/tests' },
      { label: 'Open Concerns', value: openConcerns,    Icon: MessageSquare, color: 'bg-rose-100 text-rose-700',       to: '/parents' },
    ];
    const quickLinks = [
      { label: 'Take Attendance', Icon: CalendarCheck, to: '/attendance' },
      { label: 'Add Test Score',  Icon: ClipboardList, to: '/tests/new' },
      { label: 'Study Materials', Icon: BookOpen,      to: '/materials' },
      { label: 'Parent Portal',   Icon: MessageSquare, to: '/parents' },
    ];

    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-stone-900">Welcome back 👋</h2>
          <p className="mt-1 text-sm text-stone-600">Here's your overview for today</p>
        </div>
        {pendingApprovals > 0 && (
          <button
            type="button"
            onClick={() => nav('/manage-users')}
            className="flex min-h-[56px] w-full items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-left active:bg-amber-100"
          >
            <div>
              <p className="text-sm font-bold text-amber-900">
                {pendingApprovals} pending {pendingApprovals === 1 ? 'registration' : 'registrations'}
              </p>
              <p className="text-xs text-amber-800">Tap to review, approve, and link users</p>
            </div>
            <ArrowRight size={18} className="shrink-0 text-amber-800" />
          </button>
        )}
        <div className="grid grid-cols-2 gap-3">
          {stats.map(({ label, value, Icon, color, to }) => (
            <button
              key={label}
              type="button"
              onClick={() => nav(to)}
              className="flex min-h-[116px] flex-col items-start gap-2 rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-sm transition-transform active:scale-[0.98]"
            >
              <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${color}`}>
                <Icon size={20} />
              </span>
              <span className="text-2xl font-bold text-stone-900">{value}</span>
              <span className="text-xs font-semibold text-stone-600">{label}</span>
            </button>
          ))}
        </div>
        <section>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-stone-500">Quick Actions</h3>
          <div className="space-y-2">
            {quickLinks.map(({ label, Icon, to }) => (
              <button
                key={to}
                type="button"
                onClick={() => nav(to)}
                className="flex min-h-[56px] w-full items-center gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm transition-colors active:bg-stone-50"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                  <Icon size={20} />
                </span>
                <span className="flex-1 text-left text-sm font-semibold text-stone-900">{label}</span>
                <ArrowRight size={16} className="text-stone-400" />
              </button>
            ))}
          </div>
        </section>
        {marksheets.length > 0 && (
          <section>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-stone-500">Recent Tests</h3>
            <div className="space-y-2">
              {marksheets.slice(-3).reverse().map((m) => {
                const student = students.find((s) => s.id === m.studentId);
                const p = pct(m.obtainedMarks, m.totalMarks);
                return (
                  <div key={m.id} className="flex items-center gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-stone-900">{student?.name ?? 'Unknown'} — {m.testName}</p>
                      <p className="text-xs text-stone-600">{m.subject} · {m.date}</p>
                    </div>
                    <span className={`rounded-lg px-2.5 py-1 text-xs font-bold ${p >= 70 ? 'bg-emerald-100 text-emerald-800' : p >= 40 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'}`}>{p}%</span>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    );
  }

  /* ── Student dashboard ── */
  if (isStudent) {
    const student = students[0];
    const recentTests = [...marksheets].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3);
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-stone-900">Hi, {user?.displayName?.split(' ')[0]} 👋</h2>
          <p className="mt-1 text-sm text-stone-600">
            {student ? `Grade ${student.grade} · ${student.board}` : 'Your student dashboard'}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl border border-stone-200 bg-white p-3.5 shadow-sm">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-100 text-brand-700"><ClipboardList size={18} /></span>
            <p className="mt-2 text-xl font-bold text-stone-900">{marksheets.length}</p>
            <p className="text-xs font-medium text-stone-600">Tests</p>
          </div>
          <div className="rounded-2xl border border-stone-200 bg-white p-3.5 shadow-sm">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700"><TrendingUp size={18} /></span>
            <p className="mt-2 text-xl font-bold text-stone-900">{avgScore}%</p>
            <p className="text-xs font-medium text-stone-600">Avg Score</p>
          </div>
          <div className="rounded-2xl border border-stone-200 bg-white p-3.5 shadow-sm">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-100 text-sky-700"><BookOpen size={18} /></span>
            <p className="mt-2 text-xl font-bold text-stone-900">{materials.length}</p>
            <p className="text-xs font-medium text-stone-600">Notes</p>
          </div>
        </div>

        <div className="space-y-2">
          <button type="button" onClick={() => nav('/tests')} className="flex min-h-[56px] w-full items-center gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm active:bg-stone-50">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><ClipboardList size={20} /></span>
            <span className="flex-1 text-left text-sm font-semibold text-stone-900">View My Grades</span>
            <ArrowRight size={16} className="text-stone-400" />
          </button>
          <button type="button" onClick={() => nav('/materials')} className="flex min-h-[56px] w-full items-center gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm active:bg-stone-50">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><BookOpen size={20} /></span>
            <span className="flex-1 text-left text-sm font-semibold text-stone-900">
              Study Materials {student ? `(Grade ${student.grade} · ${student.board})` : ''}
            </span>
            <ArrowRight size={16} className="text-stone-400" />
          </button>
        </div>

        {recentTests.length > 0 && (
          <section>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-stone-500">Recent Grades</h3>
            <div className="space-y-2">
              {recentTests.map((m) => {
                const p = pct(m.obtainedMarks, m.totalMarks);
                const g = m.grade || gradeFromPct(p);
                return (
                  <div key={m.id} className="flex items-center gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-stone-900">{m.testName}</p>
                      <p className="text-xs text-stone-600">{m.subject} · {m.obtainedMarks}/{m.totalMarks} · {m.date}</p>
                    </div>
                    <span className={`rounded-lg px-2.5 py-1 text-xs font-bold ${p >= 70 ? 'bg-emerald-100 text-emerald-800' : p >= 40 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'}`}>
                      {g} ({p}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    );
  }

  /* ── Parent dashboard ── */
  if (!isParent) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">
        <p className="font-bold">Unrecognized user role: &ldquo;{String(user?.role ?? '')}&rdquo;</p>
        <p className="mt-1 text-xs">
          In Firestore <code className="font-mono">users/{user?.uid}</code>, <code className="font-mono">role</code> must be lowercase{' '}
          <code className="font-mono">admin</code>, <code className="font-mono">student</code>, or <code className="font-mono">parent</code>.
        </p>
      </div>
    );
  }

  const presentCount = attendance.filter((a) => a.status === 'present').length;
  const attRate = attendance.length > 0 ? Math.round((presentCount / attendance.length) * 100) : 0;
  const recentChildTests = [...marksheets].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3);
  const recentAtt = [...attendance].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-stone-900">Hi, {user?.displayName?.split(' ')[0]} 👋</h2>
        <p className="mt-1 text-sm text-stone-600">
          {students.length > 0
            ? `Child Overview: ${students.map((s) => `${s.name} (Grade ${s.grade} · ${s.board})`).join(', ')}`
            : 'Your parent dashboard'}
        </p>
      </div>

      {/* child badge cards */}
      {students.length > 0 && (
        <div className="space-y-2">
          {students.map((s) => (
            <div key={s.id} className="flex items-center gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700 font-bold">
                <GraduationCap size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-stone-900">{s.name}</p>
                <p className="text-xs text-stone-600">Grade {s.grade} · {s.board}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700"><TrendingUp size={20} /></span>
          <p className="mt-2 text-2xl font-bold text-stone-900">{avgScore}%</p>
          <p className="text-xs font-semibold text-stone-600">Avg Score ({marksheets.length} tests)</p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700"><CalendarCheck size={20} /></span>
          <p className="mt-2 text-2xl font-bold text-stone-900">
            {attendance.length > 0 ? `${attRate}%` : '—'}
          </p>
          <p className="text-xs font-semibold text-stone-600">
            Attendance ({attendance.length} {attendance.length === 1 ? 'day' : 'days'})
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <button type="button" onClick={() => nav('/tests')} className="flex min-h-[56px] w-full items-center gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm active:bg-stone-50">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><ClipboardList size={20} /></span>
          <span className="flex-1 text-left text-sm font-semibold text-stone-900">View Child's Grades</span>
          <ArrowRight size={16} className="text-stone-400" />
        </button>
        <button type="button" onClick={() => nav('/parents')} className="flex min-h-[56px] w-full items-center gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm active:bg-stone-50">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><MessageSquare size={20} /></span>
          <span className="flex-1 text-left text-sm font-semibold text-stone-900">
            Concerns & Feedback {openConcerns > 0 ? `(${openConcerns} open)` : ''}
          </span>
          <ArrowRight size={16} className="text-stone-400" />
        </button>
      </div>

      {recentChildTests.length > 0 && (
        <section>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-stone-500">Latest Grades</h3>
          <div className="space-y-2">
            {recentChildTests.map((m) => {
              const child = students.find((s) => s.id === m.studentId);
              const p = pct(m.obtainedMarks, m.totalMarks);
              const g = m.grade || gradeFromPct(p);
              return (
                <div key={m.id} className="flex items-center gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-stone-900">
                      {students.length > 1 && child ? `${child.name} — ` : ''}{m.testName}
                    </p>
                    <p className="text-xs text-stone-600">{m.subject} · {m.obtainedMarks}/{m.totalMarks} · {m.date}</p>
                  </div>
                  <span className={`rounded-lg px-2.5 py-1 text-xs font-bold ${p >= 70 ? 'bg-emerald-100 text-emerald-800' : p >= 40 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'}`}>
                    {g} ({p}%)
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {recentAtt.length > 0 && (
        <section>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-stone-500">Recent Attendance</h3>
          <div className="space-y-2">
            {recentAtt.map((a) => {
              const child = students.find((s) => s.id === a.studentId);
              return (
                <div key={a.id} className="flex items-center justify-between rounded-2xl border border-stone-200 bg-white p-3.5 shadow-sm">
                  <div>
                    <p className="text-sm font-semibold text-stone-900">
                      {students.length > 1 && child ? `${child.name} · ` : ''}{a.date}
                    </p>
                    {a.note && <p className="text-xs text-stone-600">{a.note}</p>}
                  </div>
                  <span className={`rounded-lg px-2.5 py-1 text-xs font-semibold capitalize ${statusColor(a.status)}`}>
                    {a.status}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
