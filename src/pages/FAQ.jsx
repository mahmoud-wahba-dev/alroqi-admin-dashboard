import { useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import toast from "react-hot-toast";
import { toastError } from "../utils/toastError.js";
import {
  getFaqCategories,
  getAllFaqCategories,
  getFaqCategory as getCategory,
  getFaqQuestion as getQuestion,
  createFaqCategory as createCategory,
  updateFaqCategory as updateCategory,
  deleteFaqCategory as deleteCategory,
  getFaqQuestions as getAdminQuestions,
  createFaqQuestion as createQuestion,
  updateFaqQuestion as updateQuestion,
  deleteFaqQuestion as deleteQuestion,
} from "../services/faqService.js";
import { loadLocalized } from "../utils/localized.js";
import CategoryDetails from "../components/details/CategoryDetails.jsx";
import QuestionDetails from "../components/details/QuestionDetails.jsx";
import Pagination, { PAGE_SIZE } from "../components/ui/Pagination.jsx";
import TablePanel from "../components/ui/TablePanel.jsx";
import PageHeader from "../components/ui/PageHeader.jsx";
import { formatDateTime, rowNumber } from "../utils/format.js";
import Status from "../components/ui/Status.jsx";
import RowActions from "../components/ui/RowActions.jsx";
import SortByUpdated from "../components/ui/SortByUpdated.jsx";
import { orderingParam, sortByUpdatedAt } from "../utils/sortByUpdated.js";
import { rowClick } from "../utils/rowClick.js";
import { WRITABLE, pickWritable } from "../utils/writableFields.js";

const EMPTY_CAT = { slug: "", name_ar: "", name_en: "", sort_order: 0, is_active: true };
const EMPTY_Q = { category: "", question_ar: "", question_en: "", answer_ar: "", answer_en: "", sort_order: 0, is_active: true };

export default function FAQ() {
  const [allCategories, setAllCategories] = useState([]);
  const [categories, setCategories] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [activeCategory, setActiveCategory] = useState(null);
  const [loadingCats, setLoadingCats] = useState(true);
  const [loadingQs, setLoadingQs] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [count, setCount] = useState(null);
  const [catPage, setCatPage] = useState(1);
  const [catTotalPages, setCatTotalPages] = useState(1);
  const [catCount, setCatCount] = useState(null);
  const [sortDir, setSortDir] = useState("desc");
  const [opening, setOpening] = useState(false);
  const latestQuestionsRequest = useRef(0);
  const [tab, setTab] = useState("questions"); // "questions" | "categories"

  const [catForm, setCatForm] = useState(EMPTY_CAT);
  const [viewingCat, setViewingCat] = useState(null);
  const [editingCat, setEditingCat] = useState(null);
  const [deletingCat, setDeletingCat] = useState(null);

  const [qForm, setQForm] = useState(EMPTY_Q);
  const [viewingQ, setViewingQ] = useState(null);
  const [editingQ, setEditingQ] = useState(null);
  const [deletingQ, setDeletingQ] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const catModalRef = useRef(null);
  const catDeleteRef = useRef(null);
  const qModalRef = useRef(null);
  const qDeleteRef = useRef(null);

  function openCreateQ() {
    setEditingQ(null);
    setQForm({ ...EMPTY_Q, category: activeCategory || "" });
    qModalRef.current?.showModal();
  }

  function openCreateCat() {
    setEditingCat(null);
    setCatForm(EMPTY_CAT);
    catModalRef.current?.showModal();
  }

  function categoryName(id) {
    const c = allCategories.find((item) => item.id === id);
    return c?.name_ar || c?.name || c?.name_en || "—";
  }

  async function loadAllCats() {
    try {
      const list = await getAllFaqCategories();
      setAllCategories(list);
      if (!activeCategory && list.length > 0) setActiveCategory(list[0].id);
    } catch (err) {
      toastError(err);
    }
  }

  async function loadCatsPage() {
    setLoadingCats(true);
    try {
      const data = await getFaqCategories({
        page: catPage,
        page_size: PAGE_SIZE,
        ordering: orderingParam(sortDir),
      });
      setCatTotalPages(data?.total_pages ?? 1);
      setCatCount(data?.count ?? null);
      setCategories(sortByUpdatedAt(data?.results ?? (Array.isArray(data) ? data : []), sortDir));
    } catch (err) {
      toastError(err);
    } finally {
      setLoadingCats(false);
    }
  }

  async function loadQuestions(catId) {
    // Only the newest request may update the list.
    const requestId = ++latestQuestionsRequest.current;
    setLoadingQs(true);
    try {
      const params = {
        page,
        page_size: PAGE_SIZE,
        ordering: orderingParam(sortDir),
        ...(catId ? { category: catId } : {}),
      };
      const data = await getAdminQuestions(params);
      if (requestId !== latestQuestionsRequest.current) return;
      setQuestions(sortByUpdatedAt(Array.isArray(data) ? data : data?.results ?? [], sortDir));
      setTotalPages(data?.total_pages ?? 1);
      setCount(data?.count ?? null);
    } catch (err) {
      if (requestId === latestQuestionsRequest.current) toastError(err);
    } finally {
      if (requestId === latestQuestionsRequest.current) setLoadingQs(false);
    }
  }

  function selectCategory(id) {
    setActiveCategory(id);
    setPage(1);
  }

  useEffect(() => { loadAllCats(); }, []);
  useEffect(() => { loadCatsPage(); }, [catPage, sortDir]);
  useEffect(() => { loadQuestions(activeCategory); }, [activeCategory, page, sortDir]);

  // --- Category CRUD ---
  async function handleCatSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = pickWritable(catForm, WRITABLE.category);
      if (editingCat) { await updateCategory(editingCat.id, payload); toast.success("تم تحديث الفئة"); }
      else { await createCategory(payload); toast.success("تم إنشاء الفئة"); }
      catModalRef.current?.close();
      loadAllCats();
      loadCatsPage();
    } catch (err) { toastError(err); }
    finally { setSubmitting(false); }
  }

  async function handleCatDelete() {
    setSubmitting(true);
    try {
      await deleteCategory(deletingCat.id);
      toast.success("تم حذف الفئة");
      catDeleteRef.current?.close();
      setDeletingCat(null);
      if (activeCategory === deletingCat.id) selectCategory(null);
      loadAllCats();
      if (categories.length === 1 && catPage > 1) setCatPage(catPage - 1);
      else loadCatsPage();
    } catch (err) { toastError(err); }
    finally { setSubmitting(false); }
  }

  // --- Question CRUD ---
  async function handleQSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = pickWritable(
        { ...qForm, category: qForm.category || activeCategory },
        WRITABLE.faqQuestion,
      );
      if (editingQ) { await updateQuestion(editingQ.id, payload); toast.success("تم تحديث السؤال"); }
      else { await createQuestion(payload); toast.success("تم إنشاء السؤال"); }
      qModalRef.current?.close();
      loadQuestions(activeCategory);
    } catch (err) { toastError(err); }
    finally { setSubmitting(false); }
  }

  async function handleQDelete() {
    setSubmitting(true);
    try {
      await deleteQuestion(deletingQ.id);
      toast.success("تم حذف السؤال");
      qDeleteRef.current?.close();
      setDeletingQ(null);
      if (questions.length === 1 && page > 1) setPage(page - 1);
      else loadQuestions(activeCategory);
    } catch (err) { toastError(err); }
    finally { setSubmitting(false); }
  }

  // Loads both languages before an edit form opens.
  async function loadForEdit(load, fields) {
    setOpening(true);
    try {
      return await loadLocalized(load, fields);
    } catch (err) {
      toastError(err);
      return null;
    } finally {
      setOpening(false);
    }
  }

  async function openEditCat(row) {
    const cat = await loadForEdit((options) => getCategory(row.id, options), ["name"]);
    if (!cat) return;
    setEditingCat(cat);
    setCatForm({ slug: cat.slug || "", name_ar: cat.name_ar || "", name_en: cat.name_en || "", sort_order: cat.sort_order ?? 0, is_active: cat.is_active ?? true });
    catModalRef.current?.showModal();
  }

  async function openEditQ(row) {
    const q = await loadForEdit((options) => getQuestion(row.id, options), ["question", "answer"]);
    if (!q) return;
    setEditingQ(q);
    setQForm({ category: q.category || activeCategory, question_ar: q.question_ar || "", question_en: q.question_en || "", answer_ar: q.answer_ar || "", answer_en: q.answer_en || "", sort_order: q.sort_order ?? 0, is_active: q.is_active ?? true });
    qModalRef.current?.showModal();
  }

  return (
    <div className="space-y-5">
      <PageHeader title="الأسئلة الشائعة" subtitle="الأسئلة التي تظهر للعملاء داخل التطبيق">
        <SortByUpdated value={sortDir} onChange={(dir) => { setSortDir(dir); setPage(1); setCatPage(1); }} />
        <button className="btn btn-primary btn-sm" disabled={opening} onClick={tab === "questions" ? openCreateQ : openCreateCat}>
          <Plus size={16} /> {tab === "questions" ? "إضافة سؤال" : "إضافة فئة"}
        </button>
      </PageHeader>

      <div role="tablist" aria-label="المحتوى" className="seg-tabs">
        {[["questions", "الأسئلة"], ["categories", "الفئات"]].map(([key, label]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key}
            className="seg-tab" onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
      </div>

      {tab === "questions" && (
        <>
          {/* Category filter */}
          <div className="flex flex-wrap gap-2" role="group" aria-label="تصفية حسب الفئة">
            {[{ id: null, name_ar: "كل الفئات" }, ...allCategories].map((c) => (
              <button key={c.id ?? "all"} type="button" aria-pressed={activeCategory === c.id}
                className={`btn btn-sm font-medium ${activeCategory === c.id ? "btn-secondary" : "btn-ghost border-base-300"}`}
                onClick={() => selectCategory(c.id)}>
                {c.name_ar || c.name || c.name_en}
              </button>
            ))}
          </div>

          <TablePanel loading={loadingQs} empty={questions.length === 0} emptyTitle="لا توجد أسئلة"
            emptyHint="اختر فئة أخرى، أو أضف سؤالاً جديداً."
            footer={<Pagination page={page} totalPages={totalPages} count={count} pageSize={PAGE_SIZE} onChange={setPage} />}>
            <table className="data-table">
              <thead>
                <tr>
                  <th className="cell-index">#</th><th>السؤال والإجابة</th><th>الفئة</th><th>الحالة</th><th>آخر تحديث</th>
                  <th><span className="sr-only">إجراءات</span></th>
                </tr>
              </thead>
              <tbody>
                {questions.map((q, index) => (
                  <tr key={q.id} {...rowClick(() => setViewingQ(q))}>
                    <td className="cell-index">{rowNumber(index, page)}</td>
                    <td className="min-w-72 !py-3">
                      <span className="cell-title">{q.question_ar || q.question || q.question_en}</span>
                      <span className="cell-sub line-clamp-2 max-w-[70ch] !text-[0.8125rem] !leading-relaxed">
                        {q.answer_ar || q.answer || q.answer_en}
                      </span>
                    </td>
                    <td className="cell-nowrap">{categoryName(q.category)}</td>
                    <td><Status tone={q.is_active ? "success" : undefined}>{q.is_active ? "نشط" : "مخفي"}</Status></td>
                    <td className="cell-muted cell-nowrap">{formatDateTime(q.updated_at)}</td>
                    <td className="cell-actions">
                      <RowActions name={q.question_ar || q.question_en} disabled={opening} onView={() => setViewingQ(q)} onEdit={() => openEditQ(q)}
                        onDelete={() => { setDeletingQ(q); qDeleteRef.current?.showModal(); }} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TablePanel>
        </>
      )}

      {tab === "categories" && (
          <TablePanel loading={loadingCats} empty={categories.length === 0} emptyTitle="لا توجد فئات"
            emptyHint="أضف فئة قبل إضافة الأسئلة."
            footer={<Pagination page={catPage} totalPages={catTotalPages} count={catCount} pageSize={PAGE_SIZE} onChange={setCatPage} />}>
        <table className="data-table">
          <thead>
            <tr><th className="cell-index">#</th><th>الفئة</th><th>المعرف</th><th>الترتيب</th><th>الحالة</th><th>آخر تحديث</th><th><span className="sr-only">إجراءات</span></th></tr>
          </thead>
          <tbody>
            {categories.map((c, index) => (
              <tr key={c.id} {...rowClick(() => setViewingCat(c))}>
                <td className="cell-index">{rowNumber(index, catPage)}</td>
                <td>
                  <span className="cell-title">{c.name_ar || c.name || c.name_en}</span>
                  {c.name_en && <span className="cell-sub"><bdi dir="ltr">{c.name_en}</bdi></span>}
                </td>
                <td><bdi dir="ltr" className="cell-muted">{c.slug}</bdi></td>
                <td>{c.sort_order ?? "—"}</td>
                <td><Status tone={c.is_active ? "success" : undefined}>{c.is_active ? "مفعّلة" : "مخفية"}</Status></td>
                <td className="cell-muted cell-nowrap">{formatDateTime(c.updated_at)}</td>
                <td className="cell-actions">
                  <RowActions name={c.name_ar || c.name_en} disabled={opening} onView={() => setViewingCat(c)} onEdit={() => openEditCat(c)}
                    onDelete={() => { setDeletingCat(c); catDeleteRef.current?.showModal(); }} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
          </TablePanel>
      )}

      {/* Category Form Modal */}
      <dialog ref={catModalRef} className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg mb-4">{editingCat ? "تعديل فئة" : "إضافة فئة"}</h3>
          <form onSubmit={handleCatSubmit} className="space-y-3">
            <fieldset className="fieldset">
              <label className="label">الاسم (عربي) *</label>
              <input className="input input-bordered w-full" required value={catForm.name_ar} onChange={(e) => setCatForm((f) => ({ ...f, name_ar: e.target.value }))} />
            </fieldset>
            <fieldset className="fieldset">
              <label className="label">الاسم (إنجليزي) *</label>
              <input className="input input-bordered w-full" required value={catForm.name_en} dir="ltr" onChange={(e) => setCatForm((f) => ({ ...f, name_en: e.target.value }))} />
            </fieldset>
            <fieldset className="fieldset">
              <label className="label">المعرف (slug) *</label>
              <input className="input input-bordered w-full" required pattern="[A-Za-z0-9_\-]+" placeholder="e.g. account" value={catForm.slug} dir="ltr" onChange={(e) => setCatForm((f) => ({ ...f, slug: e.target.value }))} />
            </fieldset>
            <fieldset className="fieldset">
              <label className="label">الترتيب</label>
              <input type="number" className="input input-bordered w-full" value={catForm.sort_order} dir="ltr" onChange={(e) => setCatForm((f) => ({ ...f, sort_order: Number(e.target.value) }))} />
            </fieldset>
            <label className="label cursor-pointer gap-3 justify-start">
              <input type="checkbox" className="checkbox checkbox-primary" checked={catForm.is_active} onChange={(e) => setCatForm((f) => ({ ...f, is_active: e.target.checked }))} />
              <span>مفعّل</span>
            </label>
            <div className="modal-action">
              <button type="button" className="btn btn-ghost" onClick={() => catModalRef.current?.close()}>إلغاء</button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? <span className="loading loading-spinner loading-sm" /> : "حفظ"}
              </button>
            </div>
          </form>
        </div>
        <form method="dialog" className="modal-backdrop"><button>close</button></form>
      </dialog>

      {/* Category Delete Modal */}
      <dialog ref={catDeleteRef} className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg">حذف الفئة</h3>
          <p className="py-3">هل أنت متأكد من حذف فئة <strong>{deletingCat?.name_ar || deletingCat?.name}</strong>؟</p>
          <div className="alert alert-warning text-sm mb-3">ستُحذف جميع الأسئلة المرتبطة بهذه الفئة.</div>
          <div className="modal-action">
            <form method="dialog"><button className="btn btn-ghost">إلغاء</button></form>
            <button className="btn btn-error" onClick={handleCatDelete} disabled={submitting}>
              {submitting ? <span className="loading loading-spinner loading-sm" /> : "حذف"}
            </button>
          </div>
        </div>
        <form method="dialog" className="modal-backdrop"><button>close</button></form>
      </dialog>

      {/* Question Form Modal */}
      <dialog ref={qModalRef} className="modal">
        <div className="modal-box max-w-lg">
          <h3 className="font-bold text-lg mb-4">{editingQ ? "تعديل سؤال" : "إضافة سؤال"}</h3>
          <form onSubmit={handleQSubmit} className="space-y-3">
            <fieldset className="fieldset">
              <label className="label">الفئة *</label>
              <select className="select select-bordered w-full" required value={qForm.category} onChange={(e) => setQForm((f) => ({ ...f, category: e.target.value }))}>
                <option value="">اختر فئة</option>
                {allCategories.map((c) => <option key={c.id} value={c.id}>{c.name_ar || c.name}</option>)}
              </select>
            </fieldset>
            <fieldset className="fieldset">
              <label className="label">السؤال (عربي) *</label>
              <input className="input input-bordered w-full" required value={qForm.question_ar} onChange={(e) => setQForm((f) => ({ ...f, question_ar: e.target.value }))} />
            </fieldset>
            <fieldset className="fieldset">
              <label className="label">السؤال (إنجليزي) *</label>
              <input className="input input-bordered w-full" required value={qForm.question_en} dir="ltr" onChange={(e) => setQForm((f) => ({ ...f, question_en: e.target.value }))} />
            </fieldset>
            <fieldset className="fieldset">
              <label className="label">الإجابة (عربي) *</label>
              <textarea className="textarea textarea-bordered w-full" rows={3} required value={qForm.answer_ar} onChange={(e) => setQForm((f) => ({ ...f, answer_ar: e.target.value }))} />
            </fieldset>
            <fieldset className="fieldset">
              <label className="label">الإجابة (إنجليزي) *</label>
              <textarea className="textarea textarea-bordered w-full" rows={3} required value={qForm.answer_en} dir="ltr" onChange={(e) => setQForm((f) => ({ ...f, answer_en: e.target.value }))} />
            </fieldset>
            <label className="label cursor-pointer gap-3 justify-start">
              <input type="checkbox" className="checkbox checkbox-primary" checked={qForm.is_active} onChange={(e) => setQForm((f) => ({ ...f, is_active: e.target.checked }))} />
              <span>مفعّل</span>
            </label>
            <div className="modal-action">
              <button type="button" className="btn btn-ghost" onClick={() => qModalRef.current?.close()}>إلغاء</button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? <span className="loading loading-spinner loading-sm" /> : "حفظ"}
              </button>
            </div>
          </form>
        </div>
        <form method="dialog" className="modal-backdrop"><button>close</button></form>
      </dialog>

      {/* Question Delete Modal */}
      <dialog ref={qDeleteRef} className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg">حذف السؤال</h3>
          <p className="py-3">هل أنت متأكد من حذف هذا السؤال؟</p>
          <div className="modal-action">
            <form method="dialog"><button className="btn btn-ghost">إلغاء</button></form>
            <button className="btn btn-error" onClick={handleQDelete} disabled={submitting}>
              {submitting ? <span className="loading loading-spinner loading-sm" /> : "حذف"}
            </button>
          </div>
        </div>
        <form method="dialog" className="modal-backdrop"><button>close</button></form>
      </dialog>

      <QuestionDetails record={viewingQ} categoryName={categoryName} onClose={() => setViewingQ(null)} />
      <CategoryDetails kind="faq" record={viewingCat} onClose={() => setViewingCat(null)} />
    </div>
  );
}
