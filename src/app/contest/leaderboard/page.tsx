// src/app/contest/leaderboard/page.tsx
"use client";

import React, { useEffect, useState } from "react";

const GRADES = [
  "ALL",
  "Grade 1",
  "Grade 2",
  "Grade 3",
  "Grade 4",
  "Grade 5",
  "Grade 6",
  "Grade 7",
  "Grade 8",
  "Grade 9",
  "Grade 10",
  "Grade 11",
  "Grade 12",
];

const SUBJECTS = [
  "ALL",
  "Mathematics",
  "English",
  "Kiswahili",
  "Integrated Science",
  "Social Studies",
  "Pre-Technical Studies",
  "Agriculture & Nutrition",
  "Creative Arts & Sports",
  "CRE",
  "IRE",
];

/**
 * Public leaderboard page – shows confirmed participants filtered by Grade & Subject.
 */
export default function LeaderboardPage() {
  const [contestType, setContestType] = useState<'national' | 'weekly' | 'primary' | 'senior'>('national');
  const [grade, setGrade] = useState("ALL");
  const [subject, setSubject] = useState("ALL");
  const [leaderboard, setLeaderboard] = useState<
    Array<{
      id?: string;
      name: string;
      school: string;
      grade?: string;
      subject?: string;
      marks: number | null;
      referredByName?: string | null;
      referredByPhone?: string | null;
      referredBySchool?: string | null;
    }>
  >([]);
  const [topReferrers, setTopReferrers] = useState<
    Array<{ name: string; phone: string; school: string; confirmedReferrals: number }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const t = params.get("type");
    if (t === "weekly" || t === "primary" || t === "senior") {
      queueMicrotask(() => setContestType(t));
    }
  }, []);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      setLoading(true);
      try {
        const [res, refRes] = await Promise.all([
          fetch(`/api/contest/leaderboard?type=${contestType}&subject=${encodeURIComponent(subject)}&grade=${encodeURIComponent(grade)}`),
          fetch('/api/contest/referrals'),
        ]);
        const data = await res.json();
        const refData = await refRes.json();
        if (data.error) throw new Error(data.error);
        setLeaderboard(data.leaderboard ?? []);
        setTopReferrers(refData.topReferrers ?? []);
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Failed to load leaderboard");
      } finally {
        setLoading(false);
      }
    };
    fetchLeaderboard();
  }, [contestType, subject, grade]);

  return (
    <div className="max-w-4xl mx-auto p-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <h1 className="text-3xl font-bold">
          {contestType === "weekly"
            ? "Weekly Challenge"
            : contestType === "primary"
              ? "Primary National Contest"
              : contestType === "senior"
                ? "Senior School National Contest"
                : "National Contest"} – Public Leaderboard
        </h1>
        <div className="flex flex-wrap gap-2">
          <select
            value={contestType}
            onChange={(e) => {
              const v = e.target.value;
              setContestType(
                v === "weekly" || v === "primary" || v === "senior" ? v : "national"
              );
            }}
            className="border rounded-lg px-3 py-2 text-sm bg-white"
          >
            <option value="national">Junior School Contest (KSh 500)</option>
            <option value="primary">Primary National Contest (KSh 500)</option>
            <option value="senior">Senior School Contest (KSh 500)</option>
            <option value="weekly">Weekly Challenge (KSh 50)</option>
          </select>
          <select
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            className="border rounded-lg px-3 py-2 text-sm bg-white"
          >
            {GRADES.map((g) => (
              <option key={g} value={g}>
                {g === "ALL" ? "All Grades (6–9)" : g}
              </option>
            ))}
          </select>
          <select
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="border rounded-lg px-3 py-2 text-sm bg-white"
          >
            {SUBJECTS.map((s) => (
              <option key={s} value={s}>
                {s === "ALL" ? "All Subjects" : s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <p className="p-4">Loading leaderboard…</p>
      ) : error ? (
        <p className="p-4 text-red-600">{error}</p>
      ) : leaderboard.length === 0 ? (
        <p>No participants have been scored yet.</p>
      ) : (
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-gray-200">
              <th className="border p-2 text-left">Position</th>
              <th className="border p-2 text-left">Name</th>
              <th className="border p-2 text-left">School</th>
              <th className="border p-2 text-left">Grade</th>
              <th className="border p-2 text-left">Subject</th>
              <th className="border p-2 text-left">Referred By (Phone &amp; School)</th>
              <th className="border p-2 text-left">Marks (/100)</th>
              <th className="border p-2 text-left">Certificate</th>
            </tr>
          </thead>
          <tbody>
            {leaderboard.map((p, idx) => (
              <tr
                key={(p.id || p.name) + idx}
                className={
                  idx === 0
                    ? "bg-amber-100"
                    : idx === 1
                      ? "bg-slate-200"
                      : idx === 2
                        ? "bg-orange-100"
                        : idx % 2 === 0
                          ? "bg-white"
                          : "bg-gray-50"
                }
              >
                <td className="border p-2 font-bold">
                  #{idx + 1} {idx === 0 ? "★★★★★" : idx === 1 ? "★★★★" : idx === 2 ? "★★★" : ""}
                </td>
                <td className="border p-2">{p.name}</td>
                <td className="border p-2">{p.school}</td>
                <td className="border p-2">{p.grade || "Grade 7"}</td>
                <td className="border p-2">{p.subject || "Mathematics"}</td>
                <td className="border p-2 text-xs">
                  {p.referredByPhone || p.referredByName
                    ? `${p.referredByName || "Learner"} (${p.referredByPhone || "-"} • ${p.referredBySchool || "-"})`
                    : "-"}
                </td>
                <td className="border p-2 font-semibold">{p.marks ?? "-"}</td>
                <td className="border p-2">
                  {p.id ? (
                    <a
                      href={`/api/contest/certificate/${p.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-block px-2.5 py-1 rounded text-xs font-bold ${
                        idx < 3
                          ? "bg-amber-400 hover:bg-amber-300 text-slate-950"
                          : "bg-emerald-700 hover:bg-emerald-800 text-white"
                      }`}
                    >
                      {idx < 3 ? "★ Excellence PDF" : "Participation PDF"}
                    </a>
                  ) : (
                    "-"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* ── TOP REFERRERS LEADERBOARD ── */}
      <div className="mt-10">
        <h2 className="text-2xl font-bold mb-1">
          {contestType === "weekly"
            ? "🎁 Top Referrers Leaderboard — Win KSh 1,000!"
            : "👟 Top Referrers Leaderboard — Win KSh 2,000 + Brand New Shoes!"}
        </h2>
        <p className="text-sm text-gray-600 mb-3">
          Only confirmed &amp; paid participants count toward referral rankings.
        </p>
        {topReferrers.length === 0 ? (
          <p className="text-sm text-gray-500">No confirmed referrals recorded yet.</p>
        ) : (
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-emerald-100">
                <th className="border p-2 text-left">Rank</th>
                <th className="border p-2 text-left">Learner Name</th>
                <th className="border p-2 text-left">Phone</th>
                <th className="border p-2 text-left">School</th>
                <th className="border p-2 text-left">Confirmed Paid Referrals</th>
              </tr>
            </thead>
            <tbody>
              {topReferrers.map((r, idx) => (
                <tr key={r.phone + idx} className={idx === 0 ? "bg-amber-100 font-semibold" : "bg-white"}>
                  <td className="border p-2 font-bold">#{idx + 1}</td>
                  <td className="border p-2">{r.name}</td>
                  <td className="border p-2">{r.phone}</td>
                  <td className="border p-2">{r.school}</td>
                  <td className="border p-2 font-bold text-emerald-700">{r.confirmedReferrals}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
