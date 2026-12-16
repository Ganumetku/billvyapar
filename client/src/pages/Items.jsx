import React, { useState, useEffect, useMemo } from 'react';
import api, { getCachedWorkspaceData } from '../services/api';
import SEO from '../components/SEO';
import { getTenantId } from '../utils/tenant';
import { 
  Package, 
  Plus, 
  Search, 
  Edit3, 
  Trash2, 
  X, 
  CheckCircle2, 
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  RotateCcw,
  Boxes,
  Percent,
  IndianRupee,
  Layers,
  History,
  FileText
} from 'lucide-react';

import { GST_RATES } from '../utils/gstCalculator';

const UOM_OPTIONS = ['Pcs', 'Kg', 'Mtr', 'Box', 'Hrs', 'Set', 'Nos', 'Ltr', 'Sq.Ft', 'Pack'];

function getCachedItems() {
  try {
    const cached = getCachedWorkspaceData();
    if (cached.items && cached.items.length > 0) {
      return cached.items;
    }
    const tenantId = getTenantId();
    const raw = localStorage.getItem('billvyapar_cloud_db_v2');
    if (raw) {
      const parsed = JSON.parse(raw);
      const doublePrefixed = 'user_' + tenantId;
      if (parsed.items) {
        if (parsed.items[tenantId] && parsed.items[tenantId].length > 0) {
          return parsed.items[tenantId];
        }
        if (parsed.items[doublePrefixed] && parsed.items[doublePrefixed].length > 0) {
          return parsed.items[doublePrefixed];
        }
        if (parsed.items['default_tenant'] && parsed.items['default_tenant'].length > 0) {
          return parsed.items['default_tenant'];
        }
      }
    }
  } catch (e) {}
  return [];
}

export default function Items() {
  const initialCache = getCachedItems();
  const [items, setItems] = useState(initialCache);
  const [loading, setLoading] = useState(initialCache.length === 0);
  const [searchQuery, setSearchQuery] = useState('');
  const [stockStatusFilter, setStockStatusFilter] = useState('ALL'); // 'ALL' | 'LOW_STOCK' | 'OUT_OF_STOCK' | 'IN_STOCK'

  // Add / Edit Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [name, setName] = useState('');
  const [hsnCode, setHsnCode] = useState('');
  const [price, setPrice] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [openingStock, setOpeningStock] = useState('0');
  const [currentStock, setCurrentStock] = useState('0');
  const [lowStockThreshold, setLowStockThreshold] = useState('5');
  const [itemType, setItemType] = useState('PRODUCT'); // 'PRODUCT' | 'SERVICE'
  const [uom, setUom] = useState('Pcs');
  const [gstRate, setGstRate] = useState(18);
  const [description, setDescription] = useState('');

  // Stock Adjustment / Purchase Entry Modal State
  const [adjustingItem, setAdjustingItem] = useState(null);
  const [adjustType, setAdjustType] = useState('IN'); // 'IN' | 'OUT'
  const [adjustQty, setAdjustQty] = useState('');
  const [adjustSupplier, setAdjustSupplier] = useState('');
  const [adjustPurchasePrice, setAdjustPurchasePrice] = useState('');
  const [adjustNotes, setAdjustNotes] = useState('');
  const [adjustingSubmitting, setAdjustingSubmitting] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchItems = async () => {
    try {
      const res = await api.get('/items');
      if (res.data?.success && res.data?.data) {
        setItems(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching items:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  const openModal = (item = null) => {
    setError('');
    setSuccess('');
    if (item) {
      setEditingItem(item);
      setName(item.name || '');
      setHsnCode(item.hsnCode || '');
      setPrice(String(item.price || ''));
      setPurchasePrice(String(item.purchasePrice !== undefined ? item.purchasePrice : ''));
      setOpeningStock(String(item.openingStock !== undefined ? item.openingStock : '0'));
      setCurrentStock(String(item.currentStock !== undefined ? item.currentStock : '0'));
      setLowStockThreshold(String(item.lowStockThreshold !== undefined ? item.lowStockThreshold : '5'));
      setItemType(item.itemType || 'PRODUCT');
      setUom(item.uom || 'Pcs');
      setGstRate(item.gstRate !== undefined ? item.gstRate : 18);
      setDescription(item.description || '');
    } else {
      setEditingItem(null);
      setName('');
      setHsnCode('');
      setPrice('');
      setPurchasePrice('');
      setOpeningStock('0');
      setCurrentStock('0');
      setLowStockThreshold('5');
      setItemType('PRODUCT');
      setUom('Pcs');
      setGstRate(18);
      setDescription('');
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingItem(null);
  };

  const openStockModal = (item) => {
    setAdjustingItem(item);
    setAdjustType('IN');
    setAdjustQty('');
    setAdjustSupplier('');
    setAdjustPurchasePrice(item.purchasePrice ? String(item.purchasePrice) : '');
    setAdjustNotes('');
  };

  const closeStockModal = () => {
    setAdjustingItem(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!name.trim()) {
      setError('Item Name is required');
      return;
    }
    if (!price || isNaN(parseFloat(price)) || parseFloat(price) < 0) {
      setError('Please enter a valid selling price');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        name: name.trim(),
        hsnCode: hsnCode.trim(),
        price: parseFloat(price),
        purchasePrice: purchasePrice ? parseFloat(purchasePrice) : 0,
        openingStock: openingStock ? parseFloat(openingStock) : 0,
        currentStock: editingItem ? (currentStock ? parseFloat(currentStock) : 0) : (openingStock ? parseFloat(openingStock) : 0),
        lowStockThreshold: lowStockThreshold ? parseFloat(lowStockThreshold) : 5,
        itemType,
        uom,
        gstRate: parseInt(gstRate),
        description: description.trim()
      };

      if (editingItem) {
        const res = await api.put(`/items/${editingItem.id}`, payload);
        if (res.data.success) {
          if (res.data.data) {
            setItems(prev => prev.map(i => i.id === editingItem.id ? res.data.data : i));
          } else {
            fetchItems();
          }
          setSuccess('Item updated successfully!');
          setTimeout(closeModal, 700);
        }
      } else {
        const res = await api.post('/items', payload);
        if (res.data.success) {
          if (res.data.data) {
            setItems(prev => [res.data.data, ...prev]);
          } else {
            fetchItems();
          }
          setSuccess('Item created successfully!');
          setTimeout(closeModal, 700);
        }
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Operation failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStockAdjustSubmit = async (e) => {
    e.preventDefault();
    if (!adjustingItem) return;

    const qty = parseFloat(adjustQty);
    if (isNaN(qty) || qty <= 0) {
      alert('Please enter a valid quantity greater than 0');
      return;
    }

    try {
      setAdjustingSubmitting(true);
      const noteDetails = adjustSupplier.trim() 
        ? `${adjustNotes.trim() || 'Purchase Entry'} (Supplier: ${adjustSupplier.trim()}${adjustPurchasePrice ? `, Rate: ₹${adjustPurchasePrice}` : ''})`
        : adjustNotes.trim();

      const res = await api.post(`/items/${adjustingItem.id}/stock-adjust`, {
        type: adjustType,
        quantity: qty,
        purchasePrice: adjustPurchasePrice ? parseFloat(adjustPurchasePrice) : adjustingItem.purchasePrice,
        notes: noteDetails
      });

      if (res.data.success) {
        setItems(prev => prev.map(i => i.id === adjustingItem.id ? res.data.data : i));
        closeStockModal();
      }
    } catch (err) {
      console.error('Error updating stock:', err);
      alert(err.response?.data?.error || 'Failed to adjust stock');
    } finally {
      setAdjustingSubmitting(false);
    }
  };

  const handleDelete = async (id, itemName) => {
    if (window.confirm(`Are you sure you want to delete "${itemName}"?`)) {
      try {
        const res = await api.delete(`/items/${id}`);
        if (res.data.success) {
          setItems(prev => prev.filter(i => i.id !== id));
        }
      } catch (err) {
        console.error('Error deleting item:', err);
      }
    }
  };

  // Inventory Metrics Analytics
  const metrics = useMemo(() => {
    let totalItems = items.length;
    let totalStockValue = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;
    let totalUnitsInStock = 0;

    items.forEach(it => {
      const isProduct = (it.itemType || 'PRODUCT') === 'PRODUCT';
      const stock = parseFloat(it.currentStock || 0);
      const cost = parseFloat(it.purchasePrice || it.price || 0);
      const threshold = parseFloat(it.lowStockThreshold !== undefined ? it.lowStockThreshold : 5);

      if (isProduct) {
        totalStockValue += (stock * cost);
        totalUnitsInStock += stock;

        if (stock <= 0) {
          outOfStockCount++;
        } else if (stock <= threshold) {
          lowStockCount++;
        }
      }
    });

    return {
      totalItems,
      totalStockValue,
      lowStockCount,
      outOfStockCount,
      totalUnitsInStock
    };
  }, [items]);

  // Filtering
  const filteredItems = useMemo(() => {
    return items.filter(i => {
      const matchesSearch = !searchQuery || 
        i.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (i.hsnCode && i.hsnCode.toLowerCase().includes(searchQuery.toLowerCase()));

      if (!matchesSearch) return false;

      const isProduct = (i.itemType || 'PRODUCT') === 'PRODUCT';
      const stock = parseFloat(i.currentStock || 0);
      const threshold = parseFloat(i.lowStockThreshold !== undefined ? i.lowStockThreshold : 5);

      if (stockStatusFilter === 'LOW_STOCK') {
        return isProduct && stock > 0 && stock <= threshold;
      }
      if (stockStatusFilter === 'OUT_OF_STOCK') {
        return isProduct && stock <= 0;
      }
      if (stockStatusFilter === 'IN_STOCK') {
        return isProduct && stock > threshold;
      }

      return true;
    });
  }, [items, searchQuery, stockStatusFilter]);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, stockStatusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedItems = filteredItems.slice(startIndex, startIndex + itemsPerPage);

  // Profit Margin Calculation helper
  const calculateMargin = (sell, buy) => {
    const s = parseFloat(sell) || 0;
    const b = parseFloat(buy) || 0;
    if (b <= 0 || s <= 0) return null;
    return (((s - b) / b) * 100).toFixed(1);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 text-slate-900">
      <SEO 
        title="Items Master &amp; Inventory Stock Tracking - GSTBillo" 
        noindex={true} 
      />
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-3">
            <Package className="w-8 h-8 text-indigo-600" />
            Items &amp; Inventory Stock Master
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Manage products &amp; services catalog, stock tracking, profit margins, cost prices, and automatic stock deduction
          </p>
        </div>

        <button
          onClick={() => openModal()}
          className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md shadow-indigo-100 flex items-center justify-center gap-2 transition-all transform active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Item</span>
        </button>
      </div>

      {/* 4 Inventory Metric Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Catalog Items */}
        <div 
          onClick={() => setStockStatusFilter('ALL')}
          className={`cursor-pointer bg-white rounded-2xl p-5 border transition-all ${stockStatusFilter === 'ALL' ? 'border-slate-800 ring-2 ring-slate-100 shadow-sm' : 'border-slate-200 hover:border-slate-300 shadow-xs'}`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Catalog Master</span>
            <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
              <Boxes className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-2">
            {metrics.totalItems} Items
          </p>
          <p className="text-xs text-slate-400 mt-0.5">{metrics.totalUnitsInStock} total units in stock</p>
        </div>

        {/* Total Stock Asset Value */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-700">Total Stock Value</span>
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
              <IndianRupee className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-indigo-600 mt-2">
            ₹{metrics.totalStockValue.toLocaleString('en-IN')}.00
          </p>
          <p className="text-xs text-slate-400 mt-0.5">Asset value at purchase cost</p>
        </div>

        {/* Low Stock Items */}
        <div 
          onClick={() => setStockStatusFilter('LOW_STOCK')}
          className={`cursor-pointer bg-white rounded-2xl p-5 border transition-all ${stockStatusFilter === 'LOW_STOCK' ? 'border-amber-500 ring-2 ring-amber-100 shadow-sm' : 'border-slate-200 hover:border-slate-300 shadow-xs'}`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-700">Low Stock Alert</span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-amber-700 mt-2">
            {metrics.lowStockCount} Products
          </p>
          <p className="text-xs text-slate-400 mt-0.5">Below alert threshold</p>
        </div>

        {/* Out of Stock Items */}
        <div 
          onClick={() => setStockStatusFilter('OUT_OF_STOCK')}
          className={`cursor-pointer bg-white rounded-2xl p-5 border transition-all ${stockStatusFilter === 'OUT_OF_STOCK' ? 'border-rose-500 ring-2 ring-rose-100 shadow-sm' : 'border-slate-200 hover:border-slate-300 shadow-xs'}`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-rose-700">Out of Stock</span>
            <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-rose-600 mt-2">
            {metrics.outOfStockCount} Products
          </p>
          <p className="text-xs text-slate-400 mt-0.5">Zero units available</p>
        </div>
      </div>

      {/* Low Stock Warning Alert Banner */}
      {(metrics.lowStockCount > 0 || metrics.outOfStockCount > 0) && (
        <div className="bg-amber-50 rounded-2xl p-4 border border-amber-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 font-bold">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <div className="font-extrabold text-amber-950 text-sm">
                ⚡ Inventory Attention Needed: {metrics.lowStockCount + metrics.outOfStockCount} item(s) need restocking!
              </div>
              <div className="text-amber-800 text-xs mt-0.5">
                {metrics.outOfStockCount > 0 && `${metrics.outOfStockCount} item(s) are completely out of stock. `}
                {metrics.lowStockCount > 0 && `${metrics.lowStockCount} item(s) are running below safety threshold.`}
              </div>
            </div>
          </div>

          <button
            onClick={() => setStockStatusFilter('LOW_STOCK')}
            className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-colors shadow-xs shrink-0"
          >
            Show Low Stock Items
          </button>
        </div>
      )}

      {/* Filter Bar & Search */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search items by name or HSN..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500 font-medium"
          />
        </div>

        {/* Stock Filter Chips */}
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => setStockStatusFilter('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${stockStatusFilter === 'ALL' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            All Items ({items.length})
          </button>
          <button
            onClick={() => setStockStatusFilter('IN_STOCK')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${stockStatusFilter === 'IN_STOCK' ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}`}
          >
            In Stock
          </button>
          <button
            onClick={() => setStockStatusFilter('LOW_STOCK')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${stockStatusFilter === 'LOW_STOCK' ? 'bg-amber-600 text-white' : 'bg-amber-50 text-amber-700 hover:bg-amber-100'}`}
          >
            Low Stock ({metrics.lowStockCount})
          </button>
          <button
            onClick={() => setStockStatusFilter('OUT_OF_STOCK')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${stockStatusFilter === 'OUT_OF_STOCK' ? 'bg-rose-600 text-white' : 'bg-rose-50 text-rose-700 hover:bg-rose-100'}`}
          >
            Out of Stock ({metrics.outOfStockCount})
          </button>
        </div>
      </div>

      {/* Items Master Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-4 animate-pulse">
            <div className="h-6 bg-slate-100 rounded w-1/4"></div>
            <div className="h-14 bg-slate-100 rounded w-full"></div>
            <div className="h-14 bg-slate-100 rounded w-full"></div>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="p-16 text-center space-y-4">
            <div className="w-16 h-16 bg-indigo-50 text-indigo-500 rounded-2xl flex items-center justify-center mx-auto">
              <Package className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <p className="text-slate-800 font-bold text-base">No items found</p>
              <p className="text-slate-500 text-xs">
                {searchQuery || stockStatusFilter !== 'ALL' ? 'Try adjusting your search query or filter' : 'Add products & services to speed up invoice creation'}
              </p>
            </div>
            <button
              onClick={() => openModal()}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition-colors shadow-sm"
            >
              + Add First Item
            </button>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-4 w-12 text-center">#</th>
                    <th className="py-3.5 px-4">Item Name &amp; Type</th>
                    <th className="py-3.5 px-4">HSN/SAC</th>
                    <th className="py-3.5 px-4 text-right">Cost Price (₹)</th>
                    <th className="py-3.5 px-4 text-right">Selling Price (₹)</th>
                    <th className="py-3.5 px-4 text-center">Profit Margin</th>
                    <th className="py-3.5 px-4 text-center">GST %</th>
                    <th className="py-3.5 px-4 text-center">Current Stock</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {paginatedItems.map((item, index) => {
                    const serialNo = startIndex + index + 1;
                    const isProduct = (item.itemType || 'PRODUCT') === 'PRODUCT';
                    const stock = parseFloat(item.currentStock || 0);
                    const threshold = parseFloat(item.lowStockThreshold !== undefined ? item.lowStockThreshold : 5);
                    const margin = calculateMargin(item.price, item.purchasePrice);

                    return (
                      <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-4 px-4 text-center font-bold text-slate-400 text-xs">
                          {serialNo}
                        </td>
                        <td className="py-4 px-4">
                          <div className="font-bold text-slate-900 text-sm">{item.name}</div>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                              isProduct ? 'bg-indigo-50 text-indigo-700' : 'bg-purple-50 text-purple-700'
                            }`}>
                              {isProduct ? 'Product' : 'Service'}
                            </span>
                            {item.description && (
                              <span className="text-[11px] text-slate-400 truncate max-w-xs">{item.description}</span>
                            )}
                          </div>
                        </td>
                        <td className="py-4 px-4 font-mono text-slate-600 text-xs">
                          {item.hsnCode || '-'}
                        </td>
                        <td className="py-4 px-4 text-right font-mono text-xs text-slate-600">
                          {item.purchasePrice ? `₹${parseFloat(item.purchasePrice).toFixed(2)}` : '-'}
                        </td>
                        <td className="py-4 px-4 text-right font-extrabold text-slate-900 font-mono text-sm">
                          ₹{parseFloat(item.price || 0).toFixed(2)}
                        </td>
                        <td className="py-4 px-4 text-center">
                          {margin ? (
                            <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 font-bold text-[11px] border border-emerald-100 flex items-center justify-center gap-0.5 w-max mx-auto">
                              <TrendingUp className="w-3 h-3" />
                              <span>{margin}%</span>
                            </span>
                          ) : (
                            <span className="text-slate-400 text-xs">-</span>
                          )}
                        </td>
                        <td className="py-4 px-4 text-center">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold text-xs">
                            {item.gstRate}%
                          </span>
                        </td>
                        <td className="py-4 px-4 text-center">
                          {isProduct ? (
                            <div className="space-y-0.5">
                              <span className={`inline-block px-2.5 py-0.5 rounded-lg text-xs font-extrabold ${
                                stock <= 0
                                  ? 'bg-rose-100 text-rose-800'
                                  : stock <= threshold
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}>
                                {stock} {item.uom || 'Pcs'}
                              </span>
                              {stock <= threshold && (
                                <div className="text-[10px] font-bold text-amber-600">Low Stock</div>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400 text-xs">N/A (Service)</span>
                          )}
                        </td>
                        <td className="py-4 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {isProduct && (
                              <button
                                onClick={() => openStockModal(item)}
                                className="px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs border border-indigo-200 flex items-center gap-1 transition-colors"
                                title="Adjust Stock (Stock In / Stock Out)"
                              >
                                <Boxes className="w-3.5 h-3.5" />
                                <span>Stock ±</span>
                              </button>
                            )}
                            <button
                              onClick={() => openModal(item)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                              title="Edit Item"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(item.id, item.name)}
                              className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 transition-colors"
                              title="Delete Item"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Bottom Bar */}
            {filteredItems.length > 0 && (
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-600">
                <div className="font-medium">
                  Showing <span className="font-bold text-slate-900">{startIndex + 1}</span> to <span className="font-bold text-slate-900">{Math.min(startIndex + itemsPerPage, filteredItems.length)}</span> of <span className="font-bold text-slate-900">{filteredItems.length}</span> items
                </div>

                <div className="flex items-center gap-1.5 self-end sm:self-auto">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-40 font-semibold transition-colors shadow-xs flex items-center gap-1"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Prev</span>
                  </button>

                  <div className="flex items-center gap-1">
                    {Array.from({ length: totalPages }, (_, i) => i + 1)
                      .filter(page => page === 1 || page === totalPages || Math.abs(page - currentPage) <= 1)
                      .map((page, idx, arr) => {
                        const showEllipsis = idx > 0 && page - arr[idx - 1] > 1;
                        return (
                          <React.Fragment key={page}>
                            {showEllipsis && <span className="px-1 text-slate-400 font-bold">...</span>}
                            <button
                              onClick={() => setCurrentPage(page)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                                currentPage === page
                                  ? 'bg-indigo-600 text-white shadow-xs'
                                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              {page}
                            </button>
                          </React.Fragment>
                        );
                      })}
                  </div>

                  <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-40 font-semibold transition-colors shadow-xs flex items-center gap-1"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Stock In / Out Adjustment Modal */}
      {adjustingItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full border border-slate-200 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                  <Boxes className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Adjust Inventory Stock</h3>
                  <p className="text-xs text-slate-500">{adjustingItem.name}</p>
                </div>
              </div>
              <button onClick={closeStockModal} className="p-1.5 rounded-xl bg-slate-100 text-slate-500 hover:bg-slate-200">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <div className="flex justify-between text-slate-600">
                <span>Current Stock Balance:</span>
                <span className="font-extrabold text-slate-900 text-sm font-mono">
                  {parseFloat(adjustingItem.currentStock || 0)} {adjustingItem.uom || 'Pcs'}
                </span>
              </div>
            </div>

            <form onSubmit={handleStockAdjustSubmit} className="space-y-4 text-xs">
              {/* Type Toggle: Stock In vs Stock Out */}
              <div>
                <label className="block text-slate-700 font-bold mb-1.5">Adjustment Movement Type</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAdjustType('IN')}
                    className={`py-2 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-all ${
                      adjustType === 'IN'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <ArrowUpRight className="w-4 h-4" />
                    <span>Stock In (Purchase)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdjustType('OUT')}
                    className={`py-2 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-all ${
                      adjustType === 'OUT'
                        ? 'bg-rose-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <ArrowDownRight className="w-4 h-4" />
                    <span>Stock Out (Damage/Return)</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Quantity to {adjustType === 'IN' ? 'Add' : 'Deduct'} *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(e.target.value)}
                  placeholder="e.g. 50"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-base font-extrabold focus:outline-none focus:border-indigo-500 font-mono"
                  required
                />
                {adjustQty && (
                  <div className="text-[11px] text-slate-500 mt-1 flex justify-between">
                    <span>New Balance will be:</span>
                    <span className="font-bold text-indigo-600 font-mono">
                      {adjustType === 'IN' 
                        ? (parseFloat(adjustingItem.currentStock || 0) + (parseFloat(adjustQty) || 0))
                        : Math.max(0, parseFloat(adjustingItem.currentStock || 0) - (parseFloat(adjustQty) || 0))
                      } {adjustingItem.uom || 'Pcs'}
                    </span>
                  </div>
                )}
              </div>

              {/* Purchase Entry specific fields if Stock IN */}
              {adjustType === 'IN' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-emerald-50/50 p-3 rounded-2xl border border-emerald-100">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Purchase Cost Rate (₹)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={adjustPurchasePrice}
                      onChange={(e) => setAdjustPurchasePrice(e.target.value)}
                      placeholder="e.g. 250.00"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 text-xs font-mono font-bold focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Supplier / Vendor Name</label>
                    <input
                      type="text"
                      value={adjustSupplier}
                      onChange={(e) => setAdjustSupplier(e.target.value)}
                      placeholder="e.g. ABC Wholesalers"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 text-xs focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-slate-700 font-bold mb-1">Reference / Note (Optional)</label>
                <input
                  type="text"
                  value={adjustNotes}
                  onChange={(e) => setAdjustNotes(e.target.value)}
                  placeholder={adjustType === 'IN' ? "e.g. Invoice #PO-99182 / Batch A" : "e.g. Damaged in warehouse / Returned to vendor"}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>

              {/* Recent Movement History */}
              {adjustingItem.stockHistory && adjustingItem.stockHistory.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-slate-100">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Recent Stock Movements</span>
                  <div className="max-h-28 overflow-y-auto space-y-1 divide-y divide-slate-100">
                    {adjustingItem.stockHistory.slice(0, 5).map((h, i) => (
                      <div key={i} className="flex items-center justify-between pt-1 text-[11px]">
                        <span className={`font-bold ${h.type === 'STOCK_IN' || h.type === 'OPENING' ? 'text-emerald-700' : 'text-rose-700'}`}>
                          {h.type === 'STOCK_IN' ? '+' : '-'}{h.quantity} {adjustingItem.uom || 'Pcs'} ({h.notes || h.type})
                        </span>
                        <span className="text-slate-400 font-mono">{h.date ? new Date(h.date).toLocaleDateString() : '-'}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={closeStockModal}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adjustingSubmitting}
                  className="px-5 py-2 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 transition-colors shadow-sm disabled:opacity-50"
                >
                  {adjustingSubmitting ? 'Updating...' : 'Save Stock Adjustment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Item Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full border border-slate-200 shadow-2xl space-y-5 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900">
                {editingItem ? 'Edit Item' : 'Add New Item to Catalog'}
              </h3>
              <button onClick={closeModal} className="p-1.5 rounded-xl bg-slate-100 text-slate-500 hover:bg-slate-200">
                <X className="w-4 h-4" />
              </button>
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>{success}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              {/* Item Type: Product vs Service */}
              <div>
                <label className="block text-slate-700 font-bold mb-1">Item Classification</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setItemType('PRODUCT')}
                    className={`py-2 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-all ${
                      itemType === 'PRODUCT'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <Package className="w-4 h-4" />
                    <span>Physical Product / Goods</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setItemType('SERVICE')}
                    className={`py-2 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-all ${
                      itemType === 'SERVICE'
                        ? 'bg-purple-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <FileText className="w-4 h-4" />
                    <span>Service (No Stock)</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Item / Service Name *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Wireless Mouse / Web Design Service"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500 font-medium"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">HSN / SAC Code</label>
                  <input
                    type="text"
                    value={hsnCode}
                    onChange={(e) => setHsnCode(e.target.value)}
                    placeholder="e.g. 8471"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-mono focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Unit of Measure (UOM)</label>
                  <select
                    value={uom}
                    onChange={(e) => setUom(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs font-semibold focus:outline-none focus:border-indigo-500"
                  >
                    {UOM_OPTIONS.map(u => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Pricing & Margin */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Selling Price (₹) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 text-sm font-extrabold focus:outline-none focus:border-indigo-500 font-mono"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Cost / Purchase Price (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={purchasePrice}
                    onChange={(e) => setPurchasePrice(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 text-sm font-bold focus:outline-none focus:border-indigo-500 font-mono"
                  />
                </div>

                {calculateMargin(price, purchasePrice) && (
                  <div className="sm:col-span-2 flex items-center justify-between text-xs pt-1 border-t border-slate-200 text-slate-600">
                    <span>Estimated Profit Margin:</span>
                    <span className="font-extrabold text-emerald-700 font-mono">
                      +{calculateMargin(price, purchasePrice)}%
                    </span>
                  </div>
                )}
              </div>

              {/* Stock Inputs if Product */}
              {itemType === 'PRODUCT' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">
                      {editingItem ? 'Current Stock Quantity' : 'Opening Stock Quantity'}
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={editingItem ? currentStock : openingStock}
                      onChange={(e) => editingItem ? setCurrentStock(e.target.value) : setOpeningStock(e.target.value)}
                      placeholder="0"
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-mono font-bold focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Low Stock Alert Threshold</label>
                    <input
                      type="number"
                      min="0"
                      value={lowStockThreshold}
                      onChange={(e) => setLowStockThreshold(e.target.value)}
                      placeholder="5"
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-mono focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-slate-700 font-bold mb-1">GST Tax Rate</label>
                <select
                  value={gstRate}
                  onChange={(e) => setGstRate(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs font-semibold focus:outline-none focus:border-indigo-500"
                >
                  {(!GST_RATES.includes(gstRate) ? [gstRate, ...GST_RATES].sort((a,b)=>a-b) : GST_RATES).map(r => (
                    <option key={r} value={r}>
                      {r}% GST {(r === 12 || r === 28) ? '(Legacy)' : (!GST_RATES.includes(r) ? '(Custom)' : '')}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Item Description (Optional)</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional details / specifications"
                  className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:outline-none focus:border-indigo-500 resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 transition-colors shadow-sm disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : (editingItem ? 'Save Changes' : 'Create Item')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
