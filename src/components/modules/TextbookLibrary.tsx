import React, { useEffect, useState } from 'react';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { BookOpen, ExternalLink, Info } from 'lucide-react';
import { db, OperationType, handleFirestoreError } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { HIGH_SCHOOL_SUBJECTS, TextbookLink } from '../../types/edusmart';

export const TextbookLibrary: React.FC = () => {
  const { user } = useAuth();
  const [gradeFilter, setGradeFilter] = useState<'10' | '11' | '12'>('10');
  const [subjectFilter, setSubjectFilter] = useState<string>('Tất cả');
  const [links, setLinks] = useState<TextbookLink[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    const q = query(collection(db, 'textbookLinks'), orderBy('subject', 'asc'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setLinks(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TextbookLink, 'id'>) })));
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'textbookLinks');
      }
    );
    return () => unsub();
  }, [user]);

  const filtered = links.filter(
    (item) =>
      item.grade === gradeFilter &&
      (subjectFilter === 'Tất cả' || item.subject === subjectFilter)
  );

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-[#D5EAFE] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 p-1 bg-[#EAF5FF] rounded-xl">
          {(['10', '11', '12'] as const).map((g) => (
            <button
              key={g}
              onClick={() => setGradeFilter(g)}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                gradeFilter === g
                  ? 'bg-[#1768AA] text-white'
                  : 'text-[#3E5871] hover:text-[#1768AA]'
              }`}
            >
              Lớp {g}
            </button>
          ))}
        </div>

        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-xs sm:text-sm font-medium text-[#0F2942]"
        >
          <option value="Tất cả">Tất cả môn học</option>
          {HIGH_SCHOOL_SUBJECTS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {!user ? (
        <div className="bg-white rounded-2xl border border-[#D5EAFE] p-8 text-center text-sm text-[#3E5871]">
          Vui lòng đăng nhập tài khoản nhà trường để truy cập Kho liên kết sách giáo khoa và tài liệu tham khảo chính thức.
        </div>
      ) : loading ? (
        <div className="bg-white rounded-2xl border border-[#D5EAFE] p-8 text-center text-sm text-[#54708C]">
          Đang tải thư viện học liệu lớp {gradeFilter}...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#D5EAFE] p-8 text-center space-y-2">
          <Info className="w-7 h-7 text-[#4C9FE0] mx-auto" />
          <h4 className="text-base font-bold text-[#0F2942]">
            Chưa có học liệu được cập nhật cho Lớp {gradeFilter}
            {subjectFilter !== 'Tất cả' ? ` – Môn ${subjectFilter}` : ''}
          </h4>
          <p className="text-xs sm:text-sm text-[#54708C] max-w-lg mx-auto">
            Hệ thống không tự tạo đường dẫn giả. Liên kết sách giáo khoa và tài liệu tham khảo chính thức sẽ do Quản trị viên nhà trường trực tiếp cập nhật tại mục Quản trị hệ thống.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => (
            <div key={item.id} className="bg-white rounded-2xl border border-[#D5EAFE] p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs text-[#1768AA] font-semibold">
                  <BookOpen className="w-4 h-4" />
                  <span>Lớp {item.grade}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.subject}</span>
                </div>
                <h4 className="text-base font-bold text-[#0F2942]">{item.title}</h4>
                <p className="text-xs sm:text-sm text-[#3E5871] leading-relaxed">{item.description}</p>
                {item.referenceNote && (
                  <p className="text-xs text-[#54708C] bg-[#EAF5FF]/60 p-2.5 rounded-xl">
                    <strong>Tài liệu tham khảo:</strong> {item.referenceNote}
                  </p>
                )}
              </div>

              {item.officialUrl && item.officialUrl.startsWith('https://') ? (
                <a
                  href={item.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#4C9FE0] hover:bg-[#1768AA] text-white text-xs font-semibold transition-colors"
                >
                  Mở tài liệu chính thức
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <span className="text-xs text-[#54708C] italic">
                  Quản trị viên chưa gắn đường dẫn trực tuyến cho mục này.
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
