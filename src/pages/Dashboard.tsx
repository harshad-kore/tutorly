import { useStore } from '../store/useStore';
import { useNavigate } from 'react-router-dom';
import { pct } from '../utils/helpers';
import { today } from '../api/storage';
import {
  Users,
  CalendarCheck,
  ClipboardList,
  MessageSquare,
  BookOpen,
  TrendingUp,
  ArrowRight,
} from 'lucide-react';

export default function Dashboard() {
  const { students, attendance, marksheets, feedback, materials } = useStore();
  const nav = useNavigate();
  const t = today();

  const todayAtt = attendance.filter((a) => a.date === t);
  const presentToday = todayAtt.filter((a) => a.status === 'present').length;
  const openConcerns = feedback.filter((f) => f.status === 'open').length;

  const avgScore =
    marksheets.length > 0
      ? Math.round(
          marksheets.reduce((s, m) => s + pct(m.obtainedMarks, m.totalMarks), 0) /
            marksheets.length,
        )
      : 0;

  const stats = [
    { label: 'Students',       value: students.length,  Icon: Users,         color: 'bg-brand-100 text-brand-600',    to: '/students' },
    { label: 'Present Today',  value: presentToday,     Icon: CalendarCheck, color: 'bg-emerald-100 text-emerald-600', to: '/attendance' },
    { label: 'Avg Score',      value: `${avgScore}%`,   Icon: TrendingUp,    color: 'bg-amber-100 text-amber-600',    to: '/tests' },
    { label: 'Open Concerns',  value: openConcerns,     Icon: MessageSquare, color: 'bg-rose-100 text-rose-600',      to: '/parents' },
  ];

  const quickLinks = [
    { label: 'Take Attendance',   Icon: CalendarCheck, to: '/attendance' },
    { label: 'Add Test Score',    Icon: ClipboardList, to: '/tests/new' },
    { label: 'Study Materials',   Icon: BookOpen,      to: '/materials' },
    { label: 'Parent Portal',     Icon: MessageSquare, to: '/parents' },
  ];

  return (
    <div className="space-y-6">
      {/* greeting */}
      <div>
        <h2 className="text-2xl font-bold text-stone-900">Welcome back 👋</h2>
        <p className="mt-1 text-sm text-stone-500">
          Here's your overview for today
        </p>
      </div>

      {/* stat cards */}
      <div className="grid grid-cols-2 gap-3">
        {stats.map(({ label, value, Icon, color, to }) => (
          <button
            key={label}
            onClick={() => nav(to)}
            className="flex flex-col items-start gap-2 rounded-2xl bg-white p-4 shadow-sm border border-stone-100 active:scale-[0.98] transition-transform text-left"
          >
            <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${color}`}>
              <Icon size={20} />
            </span>
            <span className="text-2xl font-bold text-stone-900">{value}</span>
            <span className="text-xs font-medium text-stone-500">{label}</span>
          </button>
        ))}
      </div>

      {/* quick actions */}
      <section>
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-stone-400">
          Quick Actions
        </h3>
        <div className="space-y-2">
          {quickLinks.map(({ label, Icon, to }) => (
            <button
              key={to}
              onClick={() => nav(to)}
              className="flex w-full items-center gap-3 rounded-2xl bg-white p-4 shadow-sm border border-stone-100 active:bg-stone-50 transition-colors"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <Icon size={20} />
              </span>
              <span className="flex-1 text-left text-sm font-semibold text-stone-800">
                {label}
              </span>
              <ArrowRight size={16} className="text-stone-300" />
            </button>
          ))}
        </div>
      </section>

      {/* recent tests */}
      {marksheets.length > 0 && (
        <section>
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-stone-400">
            Recent Tests
          </h3>
          <div className="space-y-2">
            {marksheets.slice(-3).reverse().map((m) => {
              const student = students.find((s) => s.id === m.studentId);
              const p = pct(m.obtainedMarks, m.totalMarks);
              return (
                <div
                  key={m.id}
                  className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm border border-stone-100"
                >
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-sm font-semibold text-stone-800">
                      {student?.name ?? 'Unknown'} — {m.testName}
                    </p>
                    <p className="text-xs text-stone-400">{m.subject} · {m.date}</p>
                  </div>
                  <span
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                      p >= 70
                        ? 'bg-emerald-100 text-emerald-700'
                        : p >= 40
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {p}%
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
