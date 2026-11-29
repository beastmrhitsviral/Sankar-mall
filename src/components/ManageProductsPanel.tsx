import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Check, CheckCircle2, Edit3, Plus, Search, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/bookingStore';
import { SECTIONS } from '../lib/catalog';
import { Product, SectionSlug } from '../lib/types';
import { ProductImageUploadBox } from './ProductImageUploadBox';
import { ResilientImage } from './ResilientImage';

export function ManageProductsPanel() {
  const {
    products,
    toggleStock,
    editProductPrice,
    addProduct,
    deleteProduct,
  } = useStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [sectionFilter, setSectionFilter] = useState<'all' | SectionSlug>('all');

  // Price editing state per product
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [draftPrice, setDraftPrice] = useState('');
  const [draftMrp, setDraftMrp] = useState('');
  const [savedPriceId, setSavedPriceId] = useState<string | null>(null);

  // Add new item state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newBrand, setNewBrand] = useState('');
  const [newSection, setNewSection] = useState<SectionSlug>('chocolate');
  const [newPrice, setNewPrice] = useState('');
  const [newMrp, setNewMrp] = useState('');
  const [newUnit, setNewUnit] = useState('');
  const [newImageDataUrl, setNewImageDataUrl] = useState('');
  const [newImageFileName, setNewImageFileName] = useState('');
  const [newAddedMsg, setNewAddedMsg] = useState<string | null>(null);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchesSection = sectionFilter === 'all' || p.sectionSlug === sectionFilter;
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q);
      return matchesSection && matchesQuery;
    });
  }, [products, searchQuery, sectionFilter]);

  const startPriceEdit = (p: Product) => {
    setEditingPriceId(p.id);
    setDraftPrice(String(p.price));
    setDraftMrp(String(p.mrp));
  };

  const commitPriceEdit = (productId: string) => {
    const pNum = Number(draftPrice);
    const mNum = Number(draftMrp);
    if (!Number.isFinite(pNum) || pNum <= 0) return;
    editProductPrice(productId, pNum, Number.isFinite(mNum) && mNum > 0 ? mNum : undefined);
    setEditingPriceId(null);
    setSavedPriceId(productId);
    window.setTimeout(() => setSavedPriceId(null), 1600);
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    const sectionMeta = SECTIONS.find((s) => s.slug === newSection) || SECTIONS[0];
    const pNum = Number(newPrice);
    const mNum = Number(newMrp) || pNum;
    if (!newName.trim() || !newBrand.trim() || !pNum || pNum <= 0) return;

    const created = addProduct({
      name: newName.trim(),
      brand: newBrand.trim(),
      sectionSlug: newSection,
      price: pNum,
      mrp: Math.max(pNum, mNum),
      unit: newUnit.trim() || '1 Unit',
      variants: [newUnit.trim() || 'Standard Pack'],
      inStock: true,
      trending: true,
      image: newImageDataUrl || sectionMeta.image,
      description: `${newName.trim()} available for Click & Collect at Shankar Mall Dhanbad.`,
      aisleLocation: `${sectionMeta.name} Section · Express Shelf`,
      highlights: ['Ready for 2-hour pickup', 'Pay at Express Counter'],
    });

    setNewAddedMsg(`Published "${created.name}" to ${sectionMeta.name} for all visitors.`);
    setNewName('');
    setNewBrand('');
    setNewPrice('');
    setNewMrp('');
    setNewUnit('');
    setNewImageDataUrl('');
    setNewImageFileName('');
    setShowAddForm(false);
    window.setTimeout(() => setNewAddedMsg(null), 3000);
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              enterKeyHint="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter products or food items..."
              aria-label="Filter catalog items"
              className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-300 bg-white text-sm outline-none focus:border-[#1E3A8A]"
            />
          </div>

          <select
            aria-label="Filter by store section"
            value={sectionFilter}
            onChange={(e) => setSectionFilter(e.target.value as 'all' | SectionSlug)}
            className="h-10 px-3 rounded-xl border border-slate-300 bg-white text-sm outline-none focus:border-[#1E3A8A]"
          >
            <option value="all">All 8 Sections ({products.length})</option>
            {SECTIONS.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={() => setShowAddForm((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F59E0B] hover:bg-amber-400 text-slate-950 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{showAddForm ? 'Hide Add Form' : '+ Add New Item'}</span>
        </motion.button>
      </div>

      {newAddedMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{newAddedMsg}</span>
        </div>
      )}

      {showAddForm && (
        <motion.form
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handleAddItem}
          className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          <div className="sm:col-span-2 lg:col-span-3">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Add New Product / Food Item
            </h2>
            <p className="text-xs text-slate-500">
              Publishes live to Firestore so every phone and visitor sees it immediately.
            </p>
          </div>

          <div className="space-y-1">
            <label htmlFor="m-name" className="block text-xs font-semibold text-slate-700">
              Item Name
            </label>
            <input
              id="m-name"
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g., Almond Crunch Bar 150g"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm outline-none focus:border-[#1E3A8A]"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="m-brand" className="block text-xs font-semibold text-slate-700">
              Brand
            </label>
            <input
              id="m-brand"
              type="text"
              required
              value={newBrand}
              onChange={(e) => setNewBrand(e.target.value)}
              placeholder="e.g., Shankar Chocolatier"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm outline-none focus:border-[#1E3A8A]"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="m-section" className="block text-xs font-semibold text-slate-700">
              Section
            </label>
            <select
              id="m-section"
              value={newSection}
              onChange={(e) => setNewSection(e.target.value as SectionSlug)}
              className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm outline-none focus:border-[#1E3A8A]"
            >
              {SECTIONS.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="m-price" className="block text-xs font-semibold text-slate-700">
              Price (₹)
            </label>
            <input
              id="m-price"
              type="number"
              min={1}
              required
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
              placeholder="250"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm font-mono outline-none focus:border-[#1E3A8A]"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="m-mrp" className="block text-xs font-semibold text-slate-700">
              MRP (₹)
            </label>
            <input
              id="m-mrp"
              type="number"
              min={1}
              value={newMrp}
              onChange={(e) => setNewMrp(e.target.value)}
              placeholder="300"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm font-mono outline-none focus:border-[#1E3A8A]"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="m-unit" className="block text-xs font-semibold text-slate-700">
              Pack / Size
            </label>
            <input
              id="m-unit"
              type="text"
              value={newUnit}
              onChange={(e) => setNewUnit(e.target.value)}
              placeholder="150 g Pack"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm outline-none focus:border-[#1E3A8A]"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <ProductImageUploadBox
              value={newImageDataUrl}
              fileName={newImageFileName}
              onChange={(dataUrl, fileName) => {
                setNewImageDataUrl(dataUrl);
                setNewImageFileName(fileName);
              }}
              fallbackPreviewSrc={
                (SECTIONS.find((s) => s.slug === newSection) || SECTIONS[0]).image
              }
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3 pt-1">
            <motion.button
              type="submit"
              whileTap={{ scale: 0.94 }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E3A8A] hover:bg-[#172E6E] text-white text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Publish Item to Store</span>
            </motion.button>
          </div>
        </motion.form>
      )}

      <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100 overflow-hidden">
        {filteredProducts.map((product) => {
          const isEditing = editingPriceId === product.id;
          const justSavedPrice = savedPriceId === product.id;

          return (
            <div
              key={product.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
            >
              <div className="flex items-center gap-3.5 min-w-0 flex-1">
                <ResilientImage
                  src={product.image}
                  alt={product.name}
                  className="w-14 h-12 rounded-xl object-cover shrink-0 bg-slate-100 border border-slate-200"
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {product.name}
                  </p>
                  <p className="text-xs text-slate-500 truncate">
                    {product.brand} · {product.unit} · {product.sectionSlug}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                {isEditing ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={1}
                      aria-label={`New price for ${product.name}`}
                      value={draftPrice}
                      onChange={(e) => setDraftPrice(e.target.value)}
                      className="w-20 h-9 px-2 rounded-lg border border-[#1E3A8A] font-mono text-xs outline-none"
                    />
                    <input
                      type="number"
                      min={1}
                      aria-label={`New MRP for ${product.name}`}
                      value={draftMrp}
                      onChange={(e) => setDraftMrp(e.target.value)}
                      className="w-20 h-9 px-2 rounded-lg border border-slate-300 font-mono text-xs outline-none"
                    />
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.9 }}
                      onClick={() => commitPriceEdit(product.id)}
                      className="h-9 px-3 rounded-lg bg-[#1E3A8A] text-white text-xs font-semibold cursor-pointer"
                    >
                      Save
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.9 }}
                      onClick={() => setEditingPriceId(null)}
                      className="h-9 px-2.5 rounded-lg border border-slate-300 text-xs text-slate-600 cursor-pointer"
                    >
                      Cancel
                    </motion.button>
                  </div>
                ) : (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.93 }}
                    onClick={() => startPriceEdit(product)}
                    aria-label={`Edit price for ${product.name}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:border-[#1E3A8A] text-xs font-mono font-semibold text-slate-800 cursor-pointer transition-colors"
                  >
                    <span>{formatINR(product.price)}</span>
                    {justSavedPrice ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Edit3 className="w-3 h-3 text-slate-400" />
                    )}
                  </motion.button>
                )}

                <motion.button
                  type="button"
                  role="switch"
                  aria-checked={product.inStock}
                  aria-label={`Toggle stock status for ${product.name}`}
                  whileTap={{ scale: 0.94 }}
                  onClick={() => toggleStock(product.id, !product.inStock)}
                  className={`inline-flex items-center gap-2.5 pl-2.5 pr-3 py-1.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer min-w-[134px] justify-between ${
                    product.inStock
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                      : 'bg-rose-50 border-rose-300 text-rose-800'
                  }`}
                >
                  <span>{product.inStock ? 'In Stock' : 'Out of Stock'}</span>
                  <span
                    className={`w-9 h-5 rounded-full p-0.5 flex items-center transition-colors ${
                      product.inStock ? 'bg-emerald-600' : 'bg-rose-500'
                    }`}
                  >
                    <motion.span
                      animate={{ x: product.inStock ? 16 : 0 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                      className="w-4 h-4 rounded-full bg-white shadow-xs will-change-transform"
                    />
                  </span>
                </motion.button>

                {product.id.startsWith('custom-') && (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.9 }}
                    onClick={() => deleteProduct(product.id)}
                    aria-label={`Delete custom product ${product.name}`}
                    className="p-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </motion.button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
