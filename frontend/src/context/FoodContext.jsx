import { useCallback, useState } from 'react';
import foodService from '../api/foodService';
import { getApiErrorMessage } from '../api/axiosClient';
import { normalizeFood } from '../utils/formatters';
import { FoodContext } from './contextHooks';

export function FoodProvider({ children }) {
  const [foods, setFoods] = useState([]);
  const [foodsLoading, setFoodsLoading] = useState(false);
  const [foodsLoadingMore, setFoodsLoadingMore] = useState(false);
  const [foodsError, setFoodsError] = useState('');
  const [pagination, setPagination] = useState({
    page: 1,
    pages: 1,
    total: 0,
  });

  const fetchFoods = useCallback(async (params = {}, options = {}) => {
    const append = Boolean(options?.append);
    if (append) {
      setFoodsLoadingMore(true);
    } else {
      setFoodsLoading(true);
    }
    setFoodsError('');
    try {
      const data = await foodService.getFoods(params);
      const normalized = (data?.foods || []).map(normalizeFood);
      setFoods((prev) => {
        if (!append) return normalized;
        const existingIds = new Set(prev.map((item) => item.id));
        const nextItems = normalized.filter((item) => !existingIds.has(item.id));
        return [...prev, ...nextItems];
      });
      setPagination({
        page: data?.page || 1,
        pages: data?.pages || 1,
        total: typeof data?.total === 'number' ? data.total : normalized.length,
      });
      return normalized;
    } catch (error) {
      const msg = getApiErrorMessage(error, 'Failed to load food listings.');
      setFoodsError(msg);
      return [];
    } finally {
      setFoodsLoading(false);
      setFoodsLoadingMore(false);
    }
  }, []);

  const createFoodListing = useCallback(async (formData) => {
    const data = await foodService.createFood(formData);
    const created = normalizeFood(data.food);
    setFoods((prev) => [created, ...prev]);
    return created;
  }, []);

  const updateFoodListing = useCallback(async (id, payload) => {
    const data = await foodService.updateFood(id, payload);
    const updated = normalizeFood(data.food);
    setFoods((prev) => prev.map((item) => (item.id === id ? updated : item)));
    return updated;
  }, []);

  const deleteFoodListing = useCallback(async (id) => {
    await foodService.deleteFood(id);
    setFoods((prev) => prev.filter((item) => item.id !== id));
  }, []);

  return (
    <FoodContext.Provider
      value={{
        foods,
        foodsLoading,
        foodsLoadingMore,
        foodsError,
        pagination,
        fetchFoods,
        createFoodListing,
        updateFoodListing,
        deleteFoodListing,
      }}
    >
      {children}
    </FoodContext.Provider>
  );
}
