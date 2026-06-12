import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';

/**
 * VirtualList
 *
 * Renders only the rows visible in the viewport plus a configurable overscan buffer.
 * Handles 10,000+ rows without performance degradation.
 *
 * Props:
 *   items        — full array of data items
 *   rowHeight    — fixed height of each row in px (default: 48)
 *   containerHeight — height of the scroll container (default: 500)
 *   overscan     — extra rows to render above/below viewport (default: 5)
 *   renderRow    — (item, index, style) => ReactNode
 *   emptyState   — ReactNode shown when items is empty
 *   className    — optional class for the container
 */
export const VirtualList = ({
  items = [],
  rowHeight = 48,
  containerHeight = 500,
  overscan = 5,
  renderRow,
  emptyState,
  style = {},
}) => {
  const containerRef = useRef(null);
  const [scrollTop, setScrollTop] = useState(0);

  const handleScroll = useCallback((e) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

  const { startIndex, endIndex, visibleItems, totalHeight, offsetY } = useMemo(() => {
    const total = items.length;
    const totalH = total * rowHeight;
    const start = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
    const visibleCount = Math.ceil(containerHeight / rowHeight);
    const end = Math.min(total - 1, start + visibleCount + overscan * 2);
    return {
      startIndex: start,
      endIndex: end,
      visibleItems: items.slice(start, end + 1),
      totalHeight: totalH,
      offsetY: start * rowHeight,
    };
  }, [items, rowHeight, containerHeight, scrollTop, overscan]);

  if (!items.length && emptyState) return emptyState;

  return (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      style={{ height: containerHeight, overflowY: 'auto', position: 'relative', ...style }}>
      {/* Full height spacer so the scrollbar is correctly sized */}
      <div style={{ height: totalHeight, position: 'relative' }}>
        {/* Only visible rows are in the DOM */}
        <div style={{ position: 'absolute', top: offsetY, left: 0, right: 0 }}>
          {visibleItems.map((item, i) => {
            const absoluteIndex = startIndex + i;
            return renderRow(item, absoluteIndex, {
              height: rowHeight,
              display: 'flex',
              alignItems: 'center',
              borderBottom: '1px solid #F0F2F5',
              boxSizing: 'border-box',
            });
          })}
        </div>
      </div>
    </div>
  );
};

/**
 * useVirtualTable
 *
 * Hook for table-style virtualization where you need precise row rendering
 * without the VirtualList container constraints.
 */
export const useVirtualTable = ({ items, rowHeight = 48, containerHeight = 600, overscan = 8 }) => {
  const [scrollTop, setScrollTop] = useState(0);
  const containerRef = useRef(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const handler = (e) => setScrollTop(e.target.scrollTop);
    el.addEventListener('scroll', handler, { passive: true });
    return () => el.removeEventListener('scroll', handler);
  }, []);

  const virtualState = useMemo(() => {
    const total = items.length;
    const start = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
    const visible = Math.ceil(containerHeight / rowHeight);
    const end = Math.min(total - 1, start + visible + overscan * 2);
    return {
      startIndex: start,
      endIndex: end,
      visibleItems: items.slice(start, end + 1),
      totalHeight: total * rowHeight,
      offsetY: start * rowHeight,
      paddingBottom: Math.max(0, (total - end - 1) * rowHeight),
    };
  }, [items, rowHeight, containerHeight, scrollTop, overscan]);

  return { containerRef, virtualState };
};

/**
 * VirtualProductGrid
 *
 * Grid-layout virtualization for the POS product selector.
 * Handles 500+ products without frame drops.
 */
export const VirtualProductGrid = ({
  products = [],
  columns = 4,
  cardHeight = 110,
  containerHeight = 500,
  onSelect,
  overscan = 2,
}) => {
  const containerRef = useRef(null);
  const [scrollTop, setScrollTop] = useState(0);

  const handleScroll = useCallback((e) => setScrollTop(e.currentTarget.scrollTop), []);

  const rows = useMemo(() => {
    const result = [];
    for (let i = 0; i < products.length; i += columns) {
      result.push(products.slice(i, i + columns));
    }
    return result;
  }, [products, columns]);

  const { startRow, endRow, totalHeight, offsetY } = useMemo(() => {
    const start = Math.max(0, Math.floor(scrollTop / cardHeight) - overscan);
    const visible = Math.ceil(containerHeight / cardHeight);
    const end = Math.min(rows.length - 1, start + visible + overscan * 2);
    return {
      startRow: start,
      endRow: end,
      totalHeight: rows.length * cardHeight,
      offsetY: start * cardHeight,
    };
  }, [rows, cardHeight, containerHeight, scrollTop, overscan]);

  const visibleRows = rows.slice(startRow, endRow + 1);

  return (
    <div ref={containerRef} onScroll={handleScroll}
      style={{ height: containerHeight, overflowY: 'auto', position: 'relative', background: '#F4F6F9', padding: '8px' }}>
      <div style={{ height: totalHeight, position: 'relative' }}>
        <div style={{ position: 'absolute', top: offsetY, left: 0, right: 0 }}>
          {visibleRows.map((row, rowIdx) => (
            <div key={startRow + rowIdx}
              style={{ display: 'grid', gridTemplateColumns: `repeat(${columns}, 1fr)`, gap: 8, marginBottom: 8, height: cardHeight - 8 }}>
              {row.map(prod => {
                const stock = parseInt(prod.total_stock) || 0;
                return (
                  <div key={prod.id} onClick={() => onSelect(prod)}
                    style={{
                      background: '#fff', border: stock <= 0 ? '1px solid #F09595' : '1px solid #E8ECF0',
                      borderRadius: 8, padding: 10, cursor: stock <= 0 ? 'not-allowed' : 'pointer',
                      opacity: stock <= 0 ? 0.55 : 1, height: cardHeight - 8, boxSizing: 'border-box',
                      display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
                    }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#111827', lineHeight: 1.3 }}>{prod.name}</div>
                    {prod.sku && <div style={{ fontSize: 10, color: '#9CA3AF', fontFamily: 'monospace' }}>{prod.sku}</div>}
                    <div>
                      <div style={{ fontSize: 14, color: '#1B3A6B', fontWeight: 800 }}>
                        ${parseFloat(prod.sellingPrice).toFixed(2)}
                      </div>
                      <div style={{ fontSize: 10, color: stock <= 0 ? '#A32D2D' : stock <= (prod.min_stock_level || 5) ? '#854F0B' : '#6B7280' }}>
                        {stock <= 0 ? 'Out of stock' : `${stock} in stock`}
                      </div>
                    </div>
                  </div>
                );
              })}
              {/* Fill empty cells in last row */}
              {row.length < columns && Array.from({ length: columns - row.length }).map((_, i) => (
                <div key={`empty-${i}`} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default VirtualList;
