'use client'

import Image from 'next/image'
import { useLocale, useTranslations } from 'next-intl'
import { useActionState, useEffect, useState, useTransition } from 'react'
import { SprayCan, Cookie, CupSoda, Pencil, Plus, Sandwich, Trash2, X } from 'lucide-react'
import { deleteProduct, saveProduct } from '@/app/(app)/actions'
import { num, time } from '@/lib/format'
import type { ProductDTO } from '@/lib/types'

const icon = { drinks: CupSoda, food: Sandwich, snacks: Cookie, cleaning: SprayCan }

export function ProductsManager({ products }: { products: ProductDTO[] }) {
  const t = useTranslations()
  const locale = useLocale()
  const [edit, setEdit] = useState<ProductDTO | 'new' | null>(null)
  const [, start] = useTransition()
  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-bold">{t('products.title')}</h1>
        <button className="btn-primary" onClick={() => setEdit('new')}><Plus className="size-4" aria-hidden />{t('products.add')}</button>
      </div>
      {(['drinks', 'food', 'snacks', 'cleaning'] as const).map((c) => {
        const Icon = icon[c]
        const list = products.filter((p) => p.category === c)
        return (
          <section key={c}>
            <h2 className="mb-2 flex items-center gap-2 font-bold"><Icon className="size-5 text-brand" aria-hidden />{t(`cat.${c}`)} <span className="num text-muted">({list.length})</span></h2>
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((p) => {
                const out = p.trackStock && p.stock <= 0
                return (
                  <li key={p.id} className={`card flex items-center gap-3 p-2 ${!p.availableToday || out ? 'opacity-60' : ''}`}>
                    <div className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-surface-2">
                      {p.image ? <Image src={p.image} alt="" fill sizes="56px" className="object-cover" /> : <Icon className="absolute inset-0 m-auto size-6 text-muted" aria-hidden />}
                    </div>
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="truncate font-semibold">{locale === 'ar' ? p.nameAr : p.nameEn}</p>
                      <p className="num text-muted">
                        {c === 'drinks' || c === 'cleaning' ? t('menu.free') : `${num(p.price)} ${t('common.currency')}`}
                        {p.trackStock && <> · {t('products.stock')}: <b className={out ? 'text-danger' : ''}>{p.stock}</b></>}
                      </p>
                      {out && p.soldOutAt && <p className="num text-xs text-danger">{t("products.soldOutAt")} <bdi dir="ltr">{time(p.soldOutAt)}</bdi></p>}
                      {!p.availableToday && <p className="text-xs text-muted">✕ {t('products.today')}</p>}
                    </div>
                    <button className="btn-ghost size-11 p-0" aria-label={t('products.save')} onClick={() => setEdit(p)}><Pencil className="size-4" /></button>
                    <button className="btn-danger size-11 p-0" aria-label={t('products.delete')} onClick={() => confirm(t('products.delete') + '?') && start(() => void deleteProduct(p.id))}><Trash2 className="size-4" /></button>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
      {edit && <ProductDialog product={edit === 'new' ? null : edit} onClose={() => setEdit(null)} />}
    </div>
  )
}

function ProductDialog({ product, onClose }: { product: ProductDTO | null; onClose: () => void }) {
  const t = useTranslations()
  const [state, action, pending] = useActionState(saveProduct, null)
  const [cat, setCat] = useState(product?.category ?? 'food')
  useEffect(() => {
    if (state?.ok) onClose()
  }, [state, onClose])
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center" onClick={onClose}>
      <form action={action} onClick={(e) => e.stopPropagation()} className="grid max-h-[90dvh] w-full max-w-md gap-3 overflow-y-auto rounded-t-2xl bg-surface p-5 sm:rounded-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">{product ? (product.nameAr) : t('products.add')}</h2>
          <button type="button" aria-label="close" className="grid size-11 place-items-center" onClick={onClose}><X className="size-5" /></button>
        </div>
        {product && <input type="hidden" name="id" value={product.id} />}
        <div><label className="label" htmlFor="nameAr">{t('products.nameAr')}</label><input id="nameAr" name="nameAr" required maxLength={60} defaultValue={product?.nameAr} className="input" /></div>
        <div><label className="label" htmlFor="nameEn">{t('products.nameEn')}</label><input id="nameEn" name="nameEn" dir="ltr" required maxLength={60} defaultValue={product?.nameEn} className="input" /></div>
        <div>
          <label className="label" htmlFor="category">{t('products.category')}</label>
          <select id="category" name="category" className="input" value={cat} onChange={(e) => setCat(e.target.value as typeof cat)}>
            <option value="drinks">{t('cat.drinks')}</option><option value="food">{t('cat.food')}</option><option value="snacks">{t('cat.snacks')}</option><option value="cleaning">{t('cat.cleaning')}</option>
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="price">{t('products.price')}</label>
            {cat === 'drinks' || cat === 'cleaning' ? <><input type="hidden" name="price" value="0" /><p className="input flex items-center text-sm text-ok">{t('products.drinksFree')}</p></> : <input id="price" name="price" type="number" inputMode="decimal" min={0} max={100000} step="0.5" required defaultValue={product?.price ?? ''} className="input num" />}
          </div>
          <div><label className="label" htmlFor="stock">{t('products.stock')}</label><input id="stock" name="stock" type="number" inputMode="numeric" min={0} max={100000} defaultValue={product?.stock ?? 0} className="input num" /></div>
        </div>
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" name="trackStock" defaultChecked={product?.trackStock ?? cat !== 'drinks'} className="size-5 accent-[var(--brand)]" />{t('products.trackStock')}</label>
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" name="availableToday" defaultChecked={product?.availableToday ?? true} className="size-5 accent-[var(--brand)]" />{t('products.today')}</label>
        <div>
          <label className="label" htmlFor="image">{t('products.image')}</label>
          <input id="image" name="image" type="file" accept="image/jpeg,image/png,image/webp" className="input py-2 text-sm"
            onChange={(e) => { const f = e.target.files?.[0]; if (f && f.size > 3 * 1024 * 1024) { alert(t('products.imageHint')); e.target.value = '' } }} />
          <p className="mt-1 text-xs text-muted">{t('products.imageHint')}</p>
        </div>
        {state && !state.ok && <p role="alert" className="rounded-xl bg-danger-soft p-2 text-sm text-danger">{t(state.error)}</p>}
        <button className="btn-primary" disabled={pending}>{t('products.save')}</button>
      </form>
    </div>
  )
}
