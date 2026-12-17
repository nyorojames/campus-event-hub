import { useEffect, useState } from 'react';
import { Button, Col, Form, Row } from 'react-bootstrap';
import { useSearchParams } from 'react-router-dom';
import { apiFetch } from '../utils/api.js';
import { useLanguage } from '../i18n/LanguageContext.jsx';

/**
 * Campus buttons (and a category dropdown) used on the home, announcements and clubs pages.
 *
 * The filter lives in the URL (?campus=canik&category=spor): clicking a button only changes
 * the URL, and the page reads searchParams.get('campus') to load the matching items.
 *
 * - label / campusLabel: screen-reader names for the whole bar and the campus buttons
 * - showCategory:        false on the clubs page, which filters by campus only
 */
export default function FilterBar({ label, campusLabel, showCategory = true }) {
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCampus = searchParams.get('campus') || '';
  const selectedCategory = searchParams.get('category') || '';

  const [campuses, setCampuses] = useState([]);
  const [categories, setCategories] = useState([]);

  // Load the campus and category names once, for the buttons and the dropdown
  useEffect(() => {
    let cancelled = false;

    async function loadOptions() {
      try {
        const [campusesRes, categoriesRes] = await Promise.all([
          apiFetch('/api/campuses'),
          apiFetch('/api/categories'),
        ]);
        if (campusesRes.ok) {
          const data = await campusesRes.json();
          if (!cancelled) setCampuses(data.campuses || []);
        }
        if (categoriesRes.ok) {
          const data = await categoriesRes.json();
          if (!cancelled) setCategories(data.categories || []);
        }
      } catch {
        // Without the options the page still works; it just shows everything
      }
    }

    loadOptions();
    return () => {
      cancelled = true;
    };
  }, []);

  // Set one filter in the URL ('' removes it), keeping the other one
  function updateFilter(key, value) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
  }

  const hasActiveFilters = Boolean(selectedCampus || selectedCategory);

  return (
    <search
      aria-label={label}
      className="bg-white border rounded p-3 mb-4 shadow-sm"
    >
      <Row className="g-3 align-items-end">
        <Col xs={12} lg={showCategory ? 7 : 12}>
          <div className="form-label fw-semibold mb-2">{t('common.campus')}</div>
          <div
            className="d-flex flex-wrap gap-2"
            role="group"
            aria-label={campusLabel}
          >
            <Button
              type="button"
              size="sm"
              variant={selectedCampus === '' ? 'dark' : 'outline-dark'}
              aria-pressed={selectedCampus === ''}
              onClick={() => updateFilter('campus', '')}
            >
              {t('common.allCampuses')}
            </Button>
            {campuses.map((campus) => {
              const isSelected = selectedCampus === campus.slug;
              return (
                <Button
                  key={campus.id}
                  type="button"
                  size="sm"
                  variant={isSelected ? 'primary' : 'outline-secondary'}
                  aria-pressed={isSelected}
                  onClick={() => updateFilter('campus', campus.slug)}
                >
                  {campus.name}
                </Button>
              );
            })}
          </div>
        </Col>

        {showCategory && (
          <>
            <Col xs={12} sm={8} lg={3}>
              <Form.Group controlId="category-filter">
                <Form.Label className="fw-semibold">
                  {t('common.category')}
                </Form.Label>
                <Form.Select
                  size="sm"
                  value={selectedCategory}
                  onChange={(e) => updateFilter('category', e.target.value)}
                >
                  <option value="">{t('common.allCategories')}</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.slug}>
                      {category.name}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>

            <Col xs={12} sm={4} lg={2} className="d-grid">
              {hasActiveFilters && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline-secondary"
                  onClick={() => setSearchParams(new URLSearchParams())} // empty = no filters
                >
                  {t('common.clearFilters')}
                </Button>
              )}
            </Col>
          </>
        )}
      </Row>
    </search>
  );
}
