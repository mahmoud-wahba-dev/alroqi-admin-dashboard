import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { KeyRound, Plus, Search, TriangleAlert, UserRound } from "lucide-react";
import toast from "react-hot-toast";
import { toastError } from "../utils/toastError.js";
import { getUsers, createUser, updateUser, deleteUser } from "../services/usersService.js";
import UserDetails from "../components/details/UserDetails.jsx";
import Pagination, { PAGE_SIZE } from "../components/ui/Pagination.jsx";
import PageHeader from "../components/ui/PageHeader.jsx";
import TablePanel from "../components/ui/TablePanel.jsx";
import Status from "../components/ui/Status.jsx";
import RowActions from "../components/ui/RowActions.jsx";
import OwnershipActions from "../components/ui/OwnershipActions.jsx";
import SortByUpdated from "../components/ui/SortByUpdated.jsx";
import { formatDateTime, rowNumber } from "../utils/format.js";
import { orderingParam, sortByUpdatedAt } from "../utils/sortByUpdated.js";
import { rowClick } from "../utils/rowClick.js";
import { WRITABLE, pickWritable } from "../utils/writableFields.js";
import { useCurrentUser } from "../utils/useCurrentUser.js";
import { toFullPhone } from "../utils/phone.js";
import PhoneField from "../components/ui/PhoneField.jsx";
import SetupLinkDialog from "../components/ui/SetupLinkDialog.jsx";

const TABS = [
  { key: "", label: "الكل" },
  { key: "true", label: "موظفون", filter: "is_staff" },
  { key: "pending", label: "بانتظار التحقق", filter: "verified" },
];

// Staff who can sign in: only they can get a setup link.
const canGetSetupLink = (u) => Boolean(u?.is_staff && u?.is_active);

// A deleted account that had history is kept with phone "deleted-…".
const isDeletedAccount = (u) => Boolean(u?.phone?.startsWith("deleted-"));

function tabIndexFromParams(params) {
  if (params.get("verified") === "pending") return 2;
  if (params.get("is_staff") === "true") return 1;
  return 0;
}

export default function Users() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [count, setCount] = useState(null);
  const [sortDir, setSortDir] = useState("desc");
  const [activeTab, setActiveTab] = useState(() => tabIndexFromParams(searchParams));
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [viewing, setViewing] = useState(null);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: "", phone: "", is_staff: false, is_active: true });
  const [createForm, setCreateForm] = useState({ name: "", phone: "", is_staff: false });
  const [submitting, setSubmitting] = useState(false);
  const [linkUser, setLinkUser] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const editModalRef = useRef(null);
  const deleteModalRef = useRef(null);
  const createModalRef = useRef(null);

  // Only a superuser may make staff, edit staff accounts or create setup links.
  const { user: me } = useCurrentUser();
  const isSuperuser = Boolean(me?.is_superuser);
  const isSelf = Boolean(me && editing && me.id === editing.id);
  // Staff accounts are read-only for everyone else (the API answers 403).
  const readOnly = Boolean(editing?.is_staff && !isSuperuser);
  // Changing either one signs the person out everywhere.
  const accessChanged = Boolean(
    editing && (form.is_active !== editing.is_active || (isSuperuser && form.is_staff !== Boolean(editing.is_staff))),
  );

  useEffect(() => {
    setActiveTab(tabIndexFromParams(searchParams));
  }, [searchParams]);

  function selectTab(index) {
    setActiveTab(index);
    setPage(1);
    const tab = TABS[index];
    if (!tab.filter) setSearchParams({}, { replace: true });
    else setSearchParams({ [tab.filter]: tab.key }, { replace: true });
  }

  async function load() {
    setLoading(true);
    try {
      const tab = TABS[activeTab];
      const params = { page, page_size: PAGE_SIZE, ordering: orderingParam(sortDir), ...(search ? { search } : {}) };
      if (tab.filter) params[tab.filter] = tab.key;
      const data = await getUsers(params);
      setTotalPages(data?.total_pages ?? 1);
      setCount(data?.count ?? null);
      setUsers(sortByUpdatedAt(data?.results ?? (Array.isArray(data) ? data : []), sortDir));
    } catch (err) {
      toastError(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [activeTab, search, page, sortDir]);

  function openEdit(u) {
    setEditing(u);
    setForm({
      name: u.name || "",
      is_active: u.is_active ?? true,
      notifications_enabled: u.notifications_enabled ?? true,
      is_staff: Boolean(u.is_staff),
    });
    editModalRef.current?.showModal();
  }

  async function handleEdit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      // `is_staff` is sent only by superusers; anyone else would get a 400.
      const keys = WRITABLE.userUpdate.filter((key) => isSuperuser || key !== "is_staff");
      const payload = pickWritable(form, keys);
      const saved = { ...editing, ...payload, ...(await updateUser(editing.id, payload)) };
      toast.success("تم تحديث المستخدم");
      editModalRef.current?.close();
      load();
      // Reactivated staff and newly made staff can't log in without a setup link.
      const gainedAccess = canGetSetupLink(saved) && !canGetSetupLink(editing);
      if (isSuperuser && gainedAccess) setLinkUser(saved);
    } catch (err) {
      toastError(err);
    } finally {
      setSubmitting(false);
    }
  }

  // Only a superuser may delete, never a superuser account or their own.
  const canDelete = (u) => isSuperuser && !u.is_superuser && u.id !== me?.id && !isDeletedAccount(u);

  function openDelete(u) {
    setDeleting(u);
    setDeleteError("");
    deleteModalRef.current?.showModal();
  }

  async function handleDelete() {
    setSubmitting(true);
    setDeleteError("");
    try {
      await deleteUser(deleting.id);
      toast.success("تم حذف الحساب");
      deleteModalRef.current?.close();
      load();
    } catch (err) {
      if (err.status === 400) setDeleteError(err.detail || err.message);
      else toastError(err);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCreate(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = pickWritable({ ...createForm, phone: toFullPhone(createForm.phone) }, WRITABLE.userCreate);
      // `is_staff` is sent only by superusers; anyone else would get a 400.
      if (!isSuperuser) delete payload.is_staff;
      const created = await createUser(payload);
      toast.success("تم إنشاء الحساب");
      createModalRef.current?.close();
      setCreateForm({ name: "", phone: "", is_staff: false });
      load();
      // A new admin has no password yet: their setup link is the next step.
      if (payload.is_staff && created?.id) setLinkUser({ is_active: true, ...payload, ...created });
    } catch (err) {
      toastError(err);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader title="المستخدمون" subtitle="حسابات العملاء والموظفين">
        <form onSubmit={(e) => { e.preventDefault(); setSearch(searchInput); setPage(1); }}>
          <label className="input input-sm flex w-60 items-center gap-2">
            <Search size={14} className="text-base-content/60" />
            <input type="search" placeholder="بحث بالاسم أو الجوال..." aria-label="بحث" className="grow"
              value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
          </label>
        </form>
        <SortByUpdated value={sortDir} onChange={(dir) => { setSortDir(dir); setPage(1); }} />
        <button className="btn btn-primary btn-sm" onClick={() => createModalRef.current?.showModal()}>
          <Plus size={16} /> إضافة مستخدم
        </button>
      </PageHeader>

      <div role="tablist" aria-label="نوع الحساب" className="seg-tabs">
        {TABS.map((t, i) => (
          <button key={t.label} type="button" role="tab" aria-selected={activeTab === i}
            className="seg-tab"
            onClick={() => selectTab(i)}>
            {t.label}
          </button>
        ))}
      </div>

      <TablePanel loading={loading} empty={users.length === 0}
        emptyTitle={TABS[activeTab]?.filter === "verified" ? "لا توجد طلبات ملكية بانتظار التحقق" : "لا يوجد مستخدمون"}
        emptyHint={TABS[activeTab]?.filter === "verified"
          ? "عندما يربط عميل وحدة بحسابه ستظهر هنا للموافقة أو الرفض."
          : "جرّب بحثاً مختلفاً أو تبويباً آخر."}
        footer={<Pagination page={page} totalPages={totalPages} count={count} pageSize={PAGE_SIZE} onChange={setPage} />}>
        <table className="data-table">
          <thead>
            <tr><th className="cell-index">#</th><th>المستخدم</th><th>الدور</th><th>الوحدة</th><th>الحالة</th><th>آخر تحديث</th><th><span className="sr-only">إجراءات</span></th></tr>
          </thead>
          <tbody>
            {users.map((u, index) => (
              <tr key={u.id} {...rowClick(() => setViewing(u))}>
                <td className="cell-index">{rowNumber(index, page)}</td>
                <td>
                  <div className="flex items-center gap-3">
                    <span className="avatar-initial" aria-hidden="true">
                      {u.name?.trim().charAt(0).toUpperCase() || <UserRound size={16} />}
                    </span>
                    <div>
                      <span className={u.name ? "cell-title" : "cell-title cell-muted"}>{u.name || "بدون اسم"}</span>
                      <span className="cell-sub"><bdi dir="ltr">{u.phone}</bdi></span>
                    </div>
                  </div>
                </td>
                <td>{u.is_superuser ? <span className="tag">مدير النظام</span> : u.is_staff ? <span className="tag">موظف</span> : "عميل"}</td>
                <td className="cell-nowrap">
                  {!u.unit ? (
                    <span className="cell-muted">غير مرتبط</span>
                  ) : u.is_verified ? (
                    <Status tone="success">مرتبط وموثّق</Status>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Status tone="warning">بانتظار التحقق</Status>
                      <OwnershipActions
                        unitId={typeof u.unit === "object" ? u.unit?.id : u.unit}
                        name={u.name || u.phone}
                        onDone={load}
                      />
                    </div>
                  )}
                </td>
                <td><Status tone={u.is_active ? "success" : "danger"}>{u.is_active ? "نشط" : "معطل"}</Status></td>
                <td className="cell-muted cell-nowrap">{formatDateTime(u.updated_at || u.last_login)}</td>
                <td className="cell-actions">
                  <div className="flex justify-end gap-1">
                    {isSuperuser && canGetSetupLink(u) && (
                      <button type="button" className="row-action" data-kind="key" title="رابط الإعداد"
                        aria-label={`رابط إعداد ${u.name || u.phone}`} onClick={() => setLinkUser(u)}>
                        <KeyRound size={16} strokeWidth={1.9} />
                      </button>
                    )}
                    <RowActions
                      name={u.name || u.phone}
                      onView={() => setViewing(u)}
                      onEdit={() => openEdit(u)}
                      onDelete={canDelete(u) ? () => openDelete(u) : undefined}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TablePanel>

      {/* Edit Modal */}
      <dialog ref={editModalRef} className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg mb-4">{readOnly ? "عرض المستخدم" : "تعديل المستخدم"}</h3>
          {readOnly && (
            <p className="alert alert-info mb-3 text-sm">حسابات الموظفين يعدّلها مدير النظام فقط.</p>
          )}
          <fieldset className="fieldset mb-3">
            <label className="label">الجوال (غير قابل للتعديل من اللوحة)</label>
            <input className="input input-bordered w-full" value={editing?.phone || ""} disabled dir="ltr" readOnly />
          </fieldset>
          <p className="text-xs text-base-content/60 mb-3">
            للقراءة فقط: الوحدة، التحقق، آخر دخول، الصلاحيات العليا. التعديل هنا: الاسم، التفعيل، الإشعارات.
          </p>
          <form onSubmit={handleEdit} className="space-y-3">
            <fieldset disabled={readOnly} className="space-y-3">
            <fieldset className="fieldset">
              <label className="label" htmlFor="edit-name">الاسم</label>
              <input id="edit-name" className="input input-bordered w-full" value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
            </fieldset>
            <label className="label cursor-pointer gap-3 justify-start">
              <input type="checkbox" className="checkbox checkbox-primary" checked={form.is_active}
                disabled={isSelf}
                onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))} />
              <span>الحساب مفعّل</span>
            </label>
            {isSuperuser && (
              <label className="label cursor-pointer gap-3 justify-start">
                <input type="checkbox" className="checkbox checkbox-primary" checked={form.is_staff}
                  disabled={isSelf}
                  onChange={(e) => setForm((f) => ({ ...f, is_staff: e.target.checked }))} />
                <span>موظف (يدخل لوحة التحكم)</span>
              </label>
            )}
            {isSelf && (
              <p className="text-xs text-base-content/60">لا يمكنك تعطيل حسابك أو إزالة صلاحية الموظف عنه.</p>
            )}
            <label className="label cursor-pointer gap-3 justify-start">
              <input type="checkbox" className="checkbox checkbox-primary" checked={form.notifications_enabled ?? true}
                onChange={(e) => setForm((f) => ({ ...f, notifications_enabled: e.target.checked }))} />
              <span>الإشعارات مفعّلة</span>
            </label>
            </fieldset>
            {accessChanged && (
              <div role="status" className="alert alert-warning items-start text-sm">
                <TriangleAlert size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>
                  سيُسجَّل خروج هذا الشخص من كل الأجهزة.
                  {canGetSetupLink(form) && " وسيحتاج رابط إعداد قبل أن يتمكن من تسجيل الدخول."}
                </span>
              </div>
            )}
            <div className="modal-action flex-wrap">
              {isSuperuser && canGetSetupLink(editing) && (
                <button type="button" className="btn btn-outline me-auto"
                  onClick={() => { editModalRef.current?.close(); setLinkUser(editing); }}>
                  <KeyRound size={16} /> رابط الإعداد
                </button>
              )}
              <button type="button" className="btn btn-ghost" onClick={() => editModalRef.current?.close()}>
                {readOnly ? "إغلاق" : "إلغاء"}
              </button>
              {!readOnly && (
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? <span className="loading loading-spinner loading-sm" /> : "حفظ"}
                </button>
              )}
            </div>
          </form>
        </div>
        <form method="dialog" className="modal-backdrop"><button>close</button></form>
      </dialog>

      {/* Create Modal */}
      <dialog ref={createModalRef} className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg mb-4">إضافة مستخدم</h3>
          <form onSubmit={handleCreate} className="space-y-3">
            <PhoneField label="رقم الجوال *" name="create-phone" required pattern="5[0-9]{8}"
              title="9 أرقام تبدأ بالرقم 5" autoComplete="off"
              value={createForm.phone}
              onChange={(e) => setCreateForm((f) => ({ ...f, phone: e.target.value }))} />
            <fieldset className="fieldset">
              <label className="label" htmlFor="create-name">الاسم *</label>
              <input id="create-name" className="input input-bordered w-full" required value={createForm.name}
                onChange={(e) => setCreateForm((f) => ({ ...f, name: e.target.value }))} />
            </fieldset>
            {isSuperuser && (
              <label className="label cursor-pointer gap-3 justify-start">
                <input type="checkbox" className="checkbox checkbox-primary" checked={createForm.is_staff}
                  onChange={(e) => setCreateForm((f) => ({ ...f, is_staff: e.target.checked }))} />
                <span>موظف (يدخل لوحة التحكم بعد إعداد حسابه)</span>
              </label>
            )}
            <div className="modal-action">
              <button type="button" className="btn btn-ghost" onClick={() => createModalRef.current?.close()}>إلغاء</button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? <span className="loading loading-spinner loading-sm" /> : "إنشاء"}
              </button>
            </div>
          </form>
        </div>
        <form method="dialog" className="modal-backdrop"><button>close</button></form>
      </dialog>

      {/* Delete Modal (superusers only) */}
      <dialog ref={deleteModalRef} className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg">حذف الحساب</h3>
          <p className="py-3">
            هل تريد حذف حساب <strong><bdi>{deleting?.name || deleting?.phone}</bdi></strong>؟
          </p>
          <ul className="list-disc space-y-1 ps-5 text-sm text-base-content/80">
            <li>تُلغى طلبات الصيانة المفتوحة.</li>
            <li>تُفك الوحدة المرتبطة بالحساب.</li>
            <li>يُحذف الاسم ورقم الجوال والجهاز المسجل.</li>
            <li>إن كان للحساب سجل طلبات يبقى السجل بدون بيانات الشخص.</li>
          </ul>
          <div className="alert alert-warning mt-3 text-sm">لا يمكن التراجع عن الحذف. لإيقاف الحساب مؤقتاً عطّله من «تعديل» بدلاً من حذفه.</div>
          {deleteError && <div role="alert" className="alert alert-error mt-3 text-sm">{deleteError}</div>}
          <div className="modal-action">
            <form method="dialog"><button className="btn btn-ghost">إلغاء</button></form>
            <button className="btn btn-error" onClick={handleDelete} disabled={submitting}>
              {submitting ? <span className="loading loading-spinner loading-sm" /> : "حذف نهائي"}
            </button>
          </div>
        </div>
        <form method="dialog" className="modal-backdrop"><button>close</button></form>
      </dialog>

      <UserDetails record={viewing} onClose={() => setViewing(null)} />
      <SetupLinkDialog key={linkUser?.id ?? "none"} user={linkUser} onClose={() => setLinkUser(null)} />
    </div>
  );
}
