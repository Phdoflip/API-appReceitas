import React, { useState, useEffect, useCallback, useMemo } from 'react';
import type { Recipe, RecipesResponse } from './types';
import styles from './App.module.css';

const RECIPES_PER_PAGE = 6;
const SORT_OPTIONS = [
  { value: 'name', label: 'Nome' },
  { value: 'rating', label: 'Nota' },
  { value: 'prepTimeMinutes', label: 'Tempo de Preparo' },
  { value: 'caloriesPerServing', label: 'Kcal por Porção' },
];

const ORDER_OPTIONS = [
  { value: 'asc', label: 'Crescente (ASC)' },
  { value: 'desc', label: 'Decrescente (DESC)' },
];

interface RecipeCardProps {
  recipe: Recipe;
  onSelect: (recipe: Recipe) => void;
}

const RecipeCard: React.FC<RecipeCardProps> = ({ recipe, onSelect }) => (
  <div className={styles.card} onClick={() => onSelect(recipe)}>
    <img src={recipe.image} alt={recipe.name} className={styles.cardImage} />
    <div className={styles.cardBody}>
      <h3 className={styles.cardName}>{recipe.name}</h3>
      <p>
        <strong className={styles.cuisineTag}>{recipe.cuisine}</strong>
      </p>
      <div className={styles.cardGrid}>
        <p>
          <small>
            Preparo: <strong>{recipe.prepTimeMinutes} min</strong>
          </small>
        </p>
        <p>
          <small>
            Cozimento: <strong>{recipe.cookTimeMinutes} min</strong>
          </small>
        </p>
        <p>
          <small>
            Porções: <strong>{recipe.servings}</strong>
          </small>
        </p>
        <p>
          <small>
            Kcal: <strong>{recipe.caloriesPerServing}</strong>
          </small>
        </p>
        <p>
          <small>
            Dificuldade: <strong>{recipe.difficulty}</strong>
          </small>
        </p>
        <p>
          <small>
            Nota: <strong>{recipe.rating.toFixed(1)}/5</strong>
          </small>
        </p>
      </div>
    </div>
  </div>
);

interface RecipeModalProps {
  recipe: Recipe;
  onClose: () => void;
}

const RecipeModal: React.FC<RecipeModalProps> = ({ recipe, onClose }) => {
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, []);

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <button className={styles.modalCloseButton} onClick={onClose}>
          &times;
        </button>
        <h2 className={styles.modalTitle}>{recipe.name}</h2>
        <div className={styles.modalDetails}>
          <img
            src={recipe.image}
            alt={recipe.name}
            className={styles.modalImage}
          />
          <div className={styles.modalInfo}>
            <p>
              **Cozinha:** {recipe.cuisine}
            </p>
            <p>
              **Tempo Total:**{' '}
              {recipe.prepTimeMinutes + recipe.cookTimeMinutes} min
            </p>
            <p>
              **Porções:** {recipe.servings}
            </p>
            <p>
              **Kcal/Porção:** {recipe.caloriesPerServing}
            </p>
            <p>
              **Nota:** {recipe.rating.toFixed(1)}/5
            </p>
            <p>
              **Dificuldade:** {recipe.difficulty}
            </p>
          </div>
        </div>

        <div className={styles.modalSection}>
          <h3 className={styles.modalSubtitle}>Ingredientes</h3>
          <ul className={styles.modalList}>
            {recipe.ingredients.map((ing, index) => (
              <li key={index}>{ing}</li>
            ))}
          </ul>
        </div>

        <div className={styles.modalSection}>
          <h3 className={styles.modalSubtitle}>Instruções de Preparo</h3>
          <ol className={styles.modalList}>
            {recipe.instructions.map((ins, index) => (
              <li key={index}>{ins}</li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
};

// --- Componente Principal da Aplicação ---
const App: React.FC = () => {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [totalRecipes, setTotalRecipes] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState(SORT_OPTIONS[0].value);
  const [order, setOrder] = useState(ORDER_OPTIONS[0].value);
  const [loading, setLoading] = useState(true);
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);

  const totalPages = useMemo(
    () => Math.ceil(totalRecipes / RECIPES_PER_PAGE),
    [totalRecipes]
  );

  const fetchRecipes = useCallback(async () => {
    setLoading(true);

    // O parâmetro 'skip' para a API é baseado em 0.
    const skip = (currentPage - 1) * RECIPES_PER_PAGE;
    const limit = RECIPES_PER_PAGE;

    let url = `https://dummyjson.com/recipes/search?limit=${limit}&skip=${skip}`;

    // Lógica de Busca (q)
    if (searchTerm) {
      url = `https://dummyjson.com/recipes/search?q=${searchTerm}&limit=${limit}&skip=${skip}`;
      // NOTA: A API dummyjson/recipes/search suporta 'q' e 'limit/skip', mas
      // o 'sortBy/order' para busca deve ser implementado manualmente no cliente
      // ou usando um endpoint de 'filter' ou 'sort' se existisse.
      // Como o endpoint de busca não suporta sort, faremos a ordenação local
      // APÓS o fetch, se o searchTerm estiver ativo.
    } else {
      // Lógica de Ordenação (sortBy/order) - SÓ FUNCIONA SEM BUSCA
      url = `https://dummyjson.com/recipes?limit=${limit}&skip=${skip}&sortBy=${sortBy}&order=${order}`;
    }

    try {
      const response = await fetch(url);
      const data: RecipesResponse = await response.json();

      let fetchedRecipes = data.recipes;

      // Ordenação local após a busca, se necessário
      if (searchTerm) {
        fetchedRecipes.sort((a, b) => {
          const aValue = a[sortBy as keyof Recipe] as any;
          const bValue = b[sortBy as keyof Recipe] as any;

          if (aValue < bValue) return order === 'asc' ? -1 : 1;
          if (aValue > bValue) return order === 'asc' ? 1 : -1;
          return 0;
        });
      }

      setRecipes(fetchedRecipes);
      setTotalRecipes(data.total);

      // Se a página atual for inválida após a busca, volte para a primeira
      if (
        data.total > 0 &&
        (currentPage - 1) * RECIPES_PER_PAGE >= data.total
      ) {
        setCurrentPage(1);
      }
    } catch (error) {
      console.error('Erro ao buscar receitas:', error);
      setRecipes([]);
      setTotalRecipes(0);
    } finally {
      setLoading(false);
    }
  }, [currentPage, searchTerm, sortBy, order]);

  // Efeito para carregar as receitas sempre que os parâmetros mudarem
  useEffect(() => {
    fetchRecipes();
  }, [fetchRecipes]);

  // Função para lidar com a busca
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1); // Redefine a página para 1 em nova busca
    fetchRecipes();
  };

  // Funções de controle de paginação
  const goToNextPage = () => {
    setCurrentPage((prev) => Math.min(prev + 1, totalPages));
  };

  const goToPrevPage = () => {
    setCurrentPage((prev) => Math.max(prev - 1, 1));
  };

  // Funções de controle de ordenação
  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSortBy(e.target.value);
    setCurrentPage(1);
  };

  const handleOrderChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setOrder(e.target.value);
    setCurrentPage(1);
  };

  // Renderização
  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1>Livro de Receitas Digital</h1>
        <p>
          Encontradas <strong>{totalRecipes}</strong> receitas. Exibindo {RECIPES_PER_PAGE} por página.
        </p>
      </header>

      {/* --- Controles de Filtro e Ordenação --- */}
      <div className={styles.controls}>
        {/* Busca */}
        <form onSubmit={handleSearch} className={styles.searchForm}>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por nome ou ingrediente..."
            className={styles.searchInput}
          />
          <button type="submit" className={styles.searchButton}>
            Buscar
          </button>
        </form>

        {/* Ordenação */}
        <div className={styles.sortControls}>
          <label htmlFor="sortBy">Ordenar por:</label>
          <select
            id="sortBy"
            value={sortBy}
            onChange={handleSortChange}
            className={styles.selectControl}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <label htmlFor="order">Ordem:</label>
          <select
            id="order"
            value={order}
            onChange={handleOrderChange}
            className={styles.selectControl}
          >
            {ORDER_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <hr className={styles.divider} />

      {/* --- Lista de Receitas --- */}
      {loading ? (
        <p className={styles.loading}>Carregando receitas...</p>
      ) : recipes.length === 0 ? (
        <p className={styles.noResults}>
          Nenhuma receita encontrada. Tente ajustar os filtros ou a busca.
        </p>
      ) : (
        <div className={styles.recipeGrid}>
          {recipes.map((recipe) => (
            <RecipeCard
              key={recipe.id}
              recipe={recipe}
              onSelect={setSelectedRecipe}
            />
          ))}
        </div>
      )}

      {/* --- Controles de Paginação --- */}
      {!loading && totalRecipes > 0 && (
        <div className={styles.pagination}>
          <button
            onClick={goToPrevPage}
            disabled={currentPage === 1}
            className={styles.paginationButton}
          >
            Anterior
          </button>
          <span>
            Página <strong>{currentPage}</strong> de <strong>{totalPages}</strong>
          </span>
          <button
            onClick={goToNextPage}
            disabled={currentPage === totalPages}
            className={styles.paginationButton}
          >
            Próxima
          </button>
        </div>
      )}

      {/* --- Modal de Detalhes --- */}
      {selectedRecipe && (
        <RecipeModal
          recipe={selectedRecipe}
          onClose={() => setSelectedRecipe(null)}
        />
      )}
    </div>
  );
};

export default App;