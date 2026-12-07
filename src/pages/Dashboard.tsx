import { format } from 'date-fns';
import { useStore } from '../store/useStore';
import { useAuth } from '../hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { pct, today, gradeFromPct, computeAttendanceSummary } from '../utils/helpers';
import {
  Users,
  CalendarCheck,
  ClipboardList,
  MessageSquare,
  BookOpen,
  ArrowRight,
  GraduationCap,
  ChevronRight,
} from 'lucide-react';

export default function Dashboard() {
  const { students, attendance, marksheets, feedback, materials, appUsers } = useStore();
  const { user, isAdmin, isStudent, isParent } = useAuth();
  const nav = useNavigate();
  const t = today();
  const todayLabel = format(new Date(), 'EEE, dd MMM');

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
    const bentoActions = [
      {
        label: 'Students',
        sub: `${students.length} enrolled`,
        Icon: Users,
        to: '/students',
        dot: 'bg-[#3F6B4E]',
      },
      {
        label: 'Attendance',
        sub: `${presentToday} present today`,
        Icon: CalendarCheck,
        to: '/attendance',
        dot: presentToday > 0 ? 'bg-[#3F6B4E]' : 'bg-[#D6B489]',
      },
      {
        label: 'Add Test Score',
        sub: `${marksheets.length} recorded`,
        Icon: ClipboardList,
        to: '/tests/new',
        dot: 'bg-[#2E3D58]',
      },
      {
        label: 'Study Notes',
        sub: `${materials.length} uploaded`,
        Icon: BookOpen,
        to: '/materials',
        dot: 'bg-[#D6B489]',
      },
    ];

    return (
      <div className="space-y-5">
        {/* Deep Slate Navy Hero Card */}
        <section className="relative overflow-hidden rounded-[26px] bg-[#2E3D58] p-5 text-white shadow-[0_12px_32px_rgba(46,61,88,0.18)]">
          <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/5" />
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-medium text-white/75">{todayLabel}</p>
              <h2 className="mt-1 truncate text-xl font-semibold tracking-tight">
                Welcome back
              </h2>
              <p className="mt-0.5 text-xs text-white/75">Class average across all tests</p>
            </div>
            <div className="shrink-0 text-right">
              <span className="tabular-nums text-4xl font-light tracking-tight">{avgScore}%</span>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2 border-t border-white/15 pt-4">
            <button
              type="button"
              onClick={() => nav('/students')}
              className="min-h-[44px] rounded-2xl bg-white/10 px-2.5 py-2 text-left transition-colors active:bg-white/20"
            >
              <p className="tabular-nums text-base font-semibold">{students.length}</p>
              <p className="text-[11px] text-white/75">Students</p>
            </button>
            <button
              type="button"
              onClick={() => nav('/attendance')}
              className="min-h-[44px] rounded-2xl bg-white/10 px-2.5 py-2 text-left transition-colors active:bg-white/20"
            >
              <p className="tabular-nums text-base font-semibold">{presentToday}</p>
              <p className="text-[11px] text-white/75">Present</p>
            </button>
            <button
              type="button"
              onClick={() => nav('/parents')}
              className="min-h-[44px] rounded-2xl bg-white/10 px-2.5 py-2 text-left transition-colors active:bg-white/20"
            >
              <p className="tabular-nums text-base font-semibold">{openConcerns}</p>
              <p className="text-[11px] text-white/75">Concerns</p>
            </button>
          </div>
        </section>

        {/* Warm Sand Pending Approval Pill */}
        {pendingApprovals > 0 && (
          <button
            type="button"
            onClick={() => nav('/manage-users')}
            className="flex min-h-[56px] w-full items-center justify-between gap-3 rounded-2xl border border-sand-200 bg-sand-100 px-4 py-3 text-left transition-colors active:bg-sand-200/70"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sand-400 text-xs font-bold text-[#1F242D]">
                {pendingApprovals}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-sand-800">
                  Pending {pendingApprovals === 1 ? 'registration' : 'registrations'}
                </p>
                <p className="text-xs text-sand-800/80">Tap to approve &amp; link users</p>
              </div>
            </div>
            <ChevronRight size={18} className="shrink-0 text-sand-800" />
          </button>
        )}

        {/* 2-Column Bento Quick Actions */}
        <section>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#5A6475]">
            Workspace
          </h3>
          <div className="grid grid-cols-2 gap-3">
            {bentoActions.map(({ label, sub, Icon, to, dot }) => (
              <button
                key={to}
                type="button"
                onClick={() => nav(to)}
                className="flex min-h-[126px] flex-col justify-between rounded-[22px] border border-slate-200/70 bg-white p-4 text-left shadow-sm transition-transform active:scale-[0.98]"
              >
                <div className="flex w-full items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F1F2F5] text-[#2E3D58]">
                    <Icon size={19} />
                  </span>
                  <span className={`h-2.5 w-2.5 rounded-full ${dot}`} />
                </div>
                <div className="mt-3">
                  <p className="text-sm font-semibold text-[#1F242D]">{label}</p>
                  <p className="mt-0.5 text-xs text-[#5A6475]">{sub}</p>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Parent Portal Full-Width Card */}
        <button
          type="button"
          onClick={() => nav('/parents')}
          className="flex min-h-[60px] w-full items-center gap-3 rounded-[22px] border border-slate-200/70 bg-white p-4 shadow-sm transition-colors active:bg-slate-50"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F5EFE6] text-sand-800">
            <MessageSquare size={19} />
          </span>
          <div className="min-w-0 flex-1 text-left">
            <p className="text-sm font-semibold text-[#1F242D]">Parent Portal</p>
            <p className="text-xs text-[#5A6475]">
              {openConcerns > 0 ? `${openConcerns} open concern(s) to review` : 'Feedback & parent notes'}
            </p>
          </div>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2E3D58] text-white">
            <ChevronRight size={16} />
          </span>
        </button>

        {/* Recent Tests */}
        {marksheets.length > 0 && (
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5A6475]">
                Recent Tests
              </h3>
              <button
                type="button"
                onClick={() => nav('/tests')}
                className="min-h-[44px] px-2 text-xs font-semibold text-[#2E3D58]"
              >
                View all
              </button>
            </div>
            <div className="space-y-2.5">
              {marksheets.slice(-3).reverse().map((m) => {
                const student = students.find((s) => s.id === m.studentId);
                const p = pct(m.obtainedMarks, m.totalMarks);
                return (
                  <div
                    key={m.id}
                    className="flex items-center gap-3 rounded-[20px] border border-slate-200/70 bg-white p-4 shadow-sm"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#1F242D]">
                        {student?.name ?? 'Unknown'} — {m.testName}
                      </p>
                      <p className="text-xs text-[#5A6475]">{m.subject} · {m.date}</p>
                    </div>
                    <span
                      className={`tabular-nums rounded-full px-3 py-1 text-xs font-bold ${
                        p >= 70
                          ? 'bg-[#E7F3EC] text-[#235337]'
                          : p >= 40
                            ? 'bg-[#F9EFE0] text-[#784E14]'
                            : 'bg-[#FCECEB] text-[#962D28]'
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

  /* ── Student dashboard ── */
  if (isStudent) {
    const student = students[0];
    const recentTests = [...marksheets].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3);
    return (
      <div className="space-y-5">
        {/* Deep Slate Navy Hero */}
        <section className="relative overflow-hidden rounded-[26px] bg-[#2E3D58] p-5 text-white shadow-[0_12px_32px_rgba(46,61,88,0.18)]">
          <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/5" />
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-medium text-white/75">{todayLabel}</p>
              <h2 className="mt-1 truncate text-xl font-semibold tracking-tight">
                Hi, {user?.displayName?.split(' ')[0]}
              </h2>
              <p className="mt-0.5 text-xs text-white/80">
                {student ? `Grade ${student.grade} · ${student.board}` : 'Student portal'}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <span className="tabular-nums text-4xl font-light tracking-tight">{avgScore}%</span>
              <p className="text-[11px] text-white/75">Average</p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2 border-t border-white/15 pt-4">
            <div className="rounded-2xl bg-white/10 px-3 py-2">
              <p className="tabular-nums text-base font-semibold">{marksheets.length}</p>
              <p className="text-[11px] text-white/75">Tests</p>
            </div>
            <div className="rounded-2xl bg-white/10 px-3 py-2">
              <p className="tabular-nums text-base font-semibold">{avgScore}%</p>
              <p className="text-[11px] text-white/75">Avg Score</p>
            </div>
            <div className="rounded-2xl bg-white/10 px-3 py-2">
              <p className="tabular-nums text-base font-semibold">{materials.length}</p>
              <p className="text-[11px] text-white/75">Notes</p>
            </div>
          </div>
        </section>

        {/* 2-Column Bento Quick Cards */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => nav('/tests')}
            className="flex min-h-[124px] flex-col justify-between rounded-[22px] border border-slate-200/70 bg-white p-4 text-left shadow-sm active:scale-[0.98]"
          >
            <div className="flex w-full items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F1F2F5] text-[#2E3D58]">
                <ClipboardList size={19} />
              </span>
              <span className="h-2.5 w-2.5 rounded-full bg-[#3F6B4E]" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#1F242D]">My Grades</p>
              <p className="mt-0.5 text-xs text-[#5A6475]">{marksheets.length} tests</p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => nav('/materials')}
            className="flex min-h-[124px] flex-col justify-between rounded-[22px] border border-slate-200/70 bg-white p-4 text-left shadow-sm active:scale-[0.98]"
          >
            <div className="flex w-full items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F5EFE6] text-sand-800">
                <BookOpen size={19} />
              </span>
              <span className="h-2.5 w-2.5 rounded-full bg-[#D6B489]" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#1F242D]">Study Notes</p>
              <p className="mt-0.5 truncate text-xs text-[#5A6475]">
                {student ? `Grade ${student.grade} · ${student.board}` : `${materials.length} files`}
              </p>
            </div>
          </button>
        </div>

        {recentTests.length > 0 && (
          <section>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#5A6475]">
              Recent Grades
            </h3>
            <div className="space-y-2.5">
              {recentTests.map((m) => {
                const p = pct(m.obtainedMarks, m.totalMarks);
                const g = m.grade || gradeFromPct(p);
                return (
                  <div key={m.id} className="flex items-center gap-3 rounded-[20px] border border-slate-200/70 bg-white p-4 shadow-sm">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#1F242D]">{m.testName}</p>
                      <p className="text-xs text-[#5A6475]">{m.subject} · {m.obtainedMarks}/{m.totalMarks} · {m.date}</p>
                    </div>
                    <span className={`tabular-nums rounded-full px-3 py-1 text-xs font-bold ${p >= 70 ? 'bg-[#E7F3EC] text-[#235337]' : p >= 40 ? 'bg-[#F9EFE0] text-[#784E14]' : 'bg-[#FCECEB] text-[#962D28]'}`}>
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
      <div className="rounded-3xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">
        <p className="font-bold">Unrecognized user role: &ldquo;{String(user?.role ?? '')}&rdquo;</p>
        <p className="mt-1 text-xs">
          In Firestore <code className="font-mono">users/{user?.uid}</code>, <code className="font-mono">role</code> must be lowercase{' '}
          <code className="font-mono">admin</code>, <code className="font-mono">student</code>, or <code className="font-mono">parent</code>.
        </p>
      </div>
    );
  }

  const attSummary = computeAttendanceSummary(attendance);
  const recentChildTests = [...marksheets].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3);

  return (
    <div className="space-y-5">
      {/* Deep Slate Navy Hero */}
      <section className="relative overflow-hidden rounded-[26px] bg-[#2E3D58] p-5 text-white shadow-[0_12px_32px_rgba(46,61,88,0.18)]">
        <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/5" />
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-white/75">{todayLabel}</p>
            <h2 className="mt-1 truncate text-xl font-semibold tracking-tight">
              Hi, {user?.displayName?.split(' ')[0]}
            </h2>
            <p className="mt-0.5 truncate text-xs text-white/80">
              {students.length > 0
                ? students.map((s) => `${s.name} · Grade ${s.grade}`).join(', ')
                : 'Parent dashboard'}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <span className="tabular-nums text-4xl font-light tracking-tight">{avgScore}%</span>
            <p className="text-[11px] text-white/75">Avg Score</p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2 border-t border-white/15 pt-4">
          <button
            type="button"
            onClick={() => nav('/tests')}
            className="min-h-[44px] rounded-2xl bg-white/10 px-2.5 py-2 text-left transition-colors active:bg-white/20"
          >
            <p className="tabular-nums text-base font-semibold">{marksheets.length}</p>
            <p className="text-[11px] text-white/75">Tests</p>
          </button>
          <button
            type="button"
            onClick={() => nav('/attendance')}
            className="min-h-[44px] rounded-2xl bg-white/10 px-2.5 py-2 text-left transition-colors active:bg-white/20"
          >
            <p className="tabular-nums text-base font-semibold">
              {attSummary.total > 0 ? `${attSummary.rate}%` : '—'}
            </p>
            <p className="text-[11px] text-white/75">Attendance</p>
          </button>
          <button
            type="button"
            onClick={() => nav('/parents')}
            className="min-h-[44px] rounded-2xl bg-white/10 px-2.5 py-2 text-left transition-colors active:bg-white/20"
          >
            <p className="tabular-nums text-base font-semibold">{openConcerns}</p>
            <p className="text-[11px] text-white/75">Open Notes</p>
          </button>
        </div>
      </section>

      {/* Linked Child Cards */}
      {students.length > 0 && (
        <div className="space-y-2">
          {students.map((s) => (
            <div key={s.id} className="flex items-center gap-3 rounded-[20px] border border-slate-200/70 bg-white p-3.5 shadow-sm">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F1F2F5] text-[#2E3D58]">
                <GraduationCap size={19} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-[#1F242D]">{s.name}</p>
                <p className="text-xs text-[#5A6475]">Grade {s.grade} · {s.board}</p>
              </div>
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#3F6B4E]" />
            </div>
          ))}
        </div>
      )}

      {/* 2-Column Bento Navigation Tiles */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => nav('/tests')}
          className="flex min-h-[124px] flex-col justify-between rounded-[22px] border border-slate-200/70 bg-white p-4 text-left shadow-sm active:scale-[0.98]"
        >
          <div className="flex w-full items-center justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F1F2F5] text-[#2E3D58]">
              <ClipboardList size={19} />
            </span>
            <span className="h-2.5 w-2.5 rounded-full bg-[#2E3D58]" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[#1F242D]">Child's Grades</p>
            <p className="mt-0.5 text-xs text-[#5A6475]">{marksheets.length} tests</p>
          </div>
        </button>
        <button
          type="button"
          onClick={() => nav('/attendance')}
          className="flex min-h-[124px] flex-col justify-between rounded-[22px] border border-slate-200/70 bg-white p-4 text-left shadow-sm active:scale-[0.98]"
        >
          <div className="flex w-full items-center justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E7F3EC] text-[#235337]">
              <CalendarCheck size={19} />
            </span>
            <span className="h-2.5 w-2.5 rounded-full bg-[#3F6B4E]" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[#1F242D]">Attendance</p>
            <p className="mt-0.5 text-xs text-[#5A6475]">
              {attSummary.total} {attSummary.total === 1 ? 'day' : 'days'} · Filter range
            </p>
          </div>
        </button>
      </div>

      {/* Warm Sand Feedback CTA */}
      <button
        type="button"
        onClick={() => nav('/parents')}
        className="flex min-h-[60px] w-full items-center gap-3 rounded-[22px] border border-sand-200 bg-sand-100 p-4 text-left active:bg-sand-200/70"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sand-400 text-[#1F242D]">
          <MessageSquare size={19} />
        </span>
        <span className="flex-1 text-sm font-semibold text-sand-800">
          Concerns &amp; Feedback {openConcerns > 0 ? `(${openConcerns} open)` : ''}
        </span>
        <ArrowRight size={17} className="text-sand-800" />
      </button>

      {recentChildTests.length > 0 && (
        <section>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#5A6475]">
            Latest Grades
          </h3>
          <div className="space-y-2.5">
            {recentChildTests.map((m) => {
              const child = students.find((s) => s.id === m.studentId);
              const p = pct(m.obtainedMarks, m.totalMarks);
              const g = m.grade || gradeFromPct(p);
              return (
                <div key={m.id} className="flex items-center gap-3 rounded-[20px] border border-slate-200/70 bg-white p-4 shadow-sm">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#1F242D]">
                      {students.length > 1 && child ? `${child.name} — ` : ''}{m.testName}
                    </p>
                    <p className="text-xs text-[#5A6475]">{m.subject} · {m.obtainedMarks}/{m.totalMarks} · {m.date}</p>
                  </div>
                  <span className={`tabular-nums rounded-full px-3 py-1 text-xs font-bold ${p >= 70 ? 'bg-[#E7F3EC] text-[#235337]' : p >= 40 ? 'bg-[#F9EFE0] text-[#784E14]' : 'bg-[#FCECEB] text-[#962D28]'}`}>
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
