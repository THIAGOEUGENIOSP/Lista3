import React, { useState } from 'react';
import { Trash2, Check, ShoppingCart, Edit3, Save, X, TrendingUp, Calculator, PieChart, Filter } from 'lucide-react';
import { supabase, ShoppingItem } from '../lib/supabase';

interface ShoppingListProps {
  items: ShoppingItem[];
  onItemsChanged: () => void;
}

export default function ShoppingList({ items, onItemsChanged }: ShoppingListProps) {
  const [updatingItems, setUpdatingItems] = useState<Set<string>>(new Set());
  const [editingPrice, setEditingPrice] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState('');
  const [editingQuantity, setEditingQuantity] = useState<string | null>(null);
  const [editQuantity, setEditQuantity] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'quantity' | 'price' | 'total'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'purchased'>('all');
  const [searchTerm, setSearchTerm] = useState<string>("");

  const filterBySearchTerm = items?.filter((item) =>
    item.item_name.toLowerCase().includes(searchTerm.toLowerCase())
  );
 

   

  const formatPrice = (value: string) => {
    const cleaned = value.replace(/\D/g, '');
    if (!cleaned) return '';
    const cents = parseInt(cleaned, 10);
    const reais = cents / 100;
    return reais.toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const handlePriceEdit = (item: ShoppingItem) => {
    setEditingPrice(item.id);
    setEditPrice(item.price > 0 ? item.price.toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }) : '');
  };

  const handlePriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatPrice(e.target.value);
    setEditPrice(formatted);
  };

  const handleSavePrice = async (id: string) => {
    try {
      const priceNumber = editPrice ? parseFloat(editPrice.replace(/\./g, '').replace(',', '.')) : 0;
      
      const { error } = await supabase
        .from('shopping_list')
        .update({ price: priceNumber })
        .eq('id', id);

      if (error) throw error;
      
      setEditingPrice(null);
      setEditPrice('');
      onItemsChanged();
    } catch (error) {
      console.error('Error updating price:', error);
      alert('Erro ao atualizar preço. Tente novamente.');
    }
  };

  const handleCancelEdit = () => {
    setEditingPrice(null);
    setEditPrice('');
  };

  const handleQuantityEdit = (item: ShoppingItem) => {
    setEditingQuantity(item.id);
    setEditQuantity(item.quantity.toString());
  };

  const handleQuantityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, ''); // Remove non-digits
    if (value === '' || (parseInt(value) > 0 && parseInt(value) <= 999)) {
      setEditQuantity(value);
    }
  };

  const handleSaveQuantity = async (id: string) => {
    try {
      const quantityNumber = editQuantity ? parseInt(editQuantity, 10) : 1;
      
      if (quantityNumber < 1) {
        alert('A quantidade deve ser maior que zero.');
        return;
      }
      
      const { error } = await supabase
        .from('shopping_list')
        .update({ quantity: quantityNumber })
        .eq('id', id);

      if (error) throw error;
      
      setEditingQuantity(null);
      setEditQuantity('');
      onItemsChanged();
    } catch (error) {
      console.error('Error updating quantity:', error);
      alert('Erro ao atualizar quantidade. Tente novamente.');
    }
  };

  const handleCancelQuantityEdit = () => {
    setEditingQuantity(null);
    setEditQuantity('');
  };

const handleToggleAll = async (markAll: boolean) => {
  try {
    const ids = items.map((item) => item.id); // todos os IDs da lista
    if (ids.length === 0) return;

    const { error } = await supabase
      .from("shopping_list")
      .update({ purchased: markAll })
      .in("id", ids); // atualiza somente os itens da lista atual

    if (error) throw error;

    onItemsChanged();
  } catch (error) {
    console.error("Erro ao atualizar todos os itens:", error);
    alert("Erro ao atualizar lista. Tente novamente.");
  }
};



  const handleTogglePurchased = async (id: string, currentStatus: boolean) => {
    setUpdatingItems(prev => new Set(prev).add(id));
    
    try {
      const { error } = await supabase
        .from('shopping_list')
        .update({ purchased: !currentStatus })
        .eq('id', id);

      if (error) throw error;
      onItemsChanged();
    } catch (error) {
      console.error('Error updating item:', error);
      alert('Erro ao atualizar item. Tente novamente.');
    } finally {
      setUpdatingItems(prev => {
        const newSet = new Set(prev);
        newSet.delete(id);
        return newSet;
      });
    }
  };

  const handleDeleteItem = async (id: string) => {
    if (!confirm('Tem certeza que deseja remover este item?')) return;

    try {
      const { error } = await supabase
        .from('shopping_list')
        .delete()
        .eq('id', id);

      if (error) throw error;
      onItemsChanged();
    } catch (error) {
      console.error('Error deleting item:', error);
      alert('Erro ao remover item. Tente novamente.');
    }
  };

  const formatCurrency = (value: number) => {
    return value.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });
  };

  const handleSort = (column: 'name' | 'quantity' | 'price' | 'total') => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('asc');
    }
  };

  // Filtrar itens
   const filteredItems = filterBySearchTerm.filter((item) => {
     if (filterStatus === "pending") return !item.purchased;
     if (filterStatus === "purchased") return item.purchased;
     return true;
   });


  // Ordenar itens
  const sortedItems = [...filteredItems].sort((a, b) => {
    let aValue: string | number;
    let bValue: string | number;
    
    switch (sortBy) {
      case 'name':
        aValue = a.item_name.toLowerCase();
        bValue = b.item_name.toLowerCase();
        break;
      case 'quantity':
        aValue = a.quantity;
        bValue = b.quantity;
        break;
      case 'price':
        aValue = a.price;
        bValue = b.price;
        break;
      case 'total':
        aValue = a.price * a.quantity;
        bValue = b.price * b.quantity;
        break;
      default:
        return 0;
    }
    
    if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
    if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
    return 0;
  });

  // Cálculos
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalValue = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const purchasedItems = items.filter(item => item.purchased);
  const pendingItems = items.filter(item => !item.purchased);
  const purchasedValue = purchasedItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const pendingValue = pendingItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const averageItemPrice = items.length > 0 ? totalValue / totalItems : 0;

  // Categorias por faixa de preço
  const priceRanges = {
    low: items.filter(item => item.price * item.quantity < 10).length,
    medium: items.filter(item => item.price * item.quantity >= 10 && item.price * item.quantity < 50).length,
    high: items.filter(item => item.price * item.quantity >= 50).length,
  };

  if (items.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-8 text-center">
        <ShoppingCart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-500 mb-2">Lista vazia</h3>
        <p className="text-gray-400">Adicione o primeiro item à sua lista de compras!</p>
      </div>
    );
  }

  return (
    

      <div className="space-y-6">
        {/* Dashboard de Estatísticas */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-4">
          <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white p-4 rounded-lg shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-100 text-xs md:text-sm">
                  Total de Itens
                </p>
                <p className="text-lg md:text-2xl font-bold">{totalItems}</p>
              </div>
              <ShoppingCart className="w-6 h-6 md:w-8 md:h-8 text-blue-200" />
            </div>
          </div>

          <div className="bg-gradient-to-r from-green-500 to-green-600 text-white p-4 rounded-lg shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-100 text-xs md:text-sm">Valor Total</p>
                <p className="text-lg md:text-2xl font-bold">
                  {formatCurrency(totalValue)}
                </p>
              </div>
              <Calculator className="w-6 h-6 md:w-8 md:h-8 text-green-200" />
            </div>
          </div>

          <div className="bg-gradient-to-r from-orange-500 to-orange-600 text-white p-4 rounded-lg shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-orange-100 text-xs md:text-sm">Pendentes</p>
                <p className="text-lg md:text-2xl font-bold">
                  {formatCurrency(pendingValue)}
                </p>
              </div>
              <TrendingUp className="w-6 h-6 md:w-8 md:h-8 text-orange-200" />
            </div>
          </div>

          <div className="bg-gradient-to-r from-purple-500 to-purple-600 text-white p-4 rounded-lg shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-100 text-xs md:text-sm">
                  Preço Médio
                </p>
                <p className="text-lg md:text-2xl font-bold">
                  {formatCurrency(averageItemPrice)}
                </p>
              </div>
              <PieChart className="w-6 h-6 md:w-8 md:h-8 text-purple-200" />
            </div>
          </div>
        </div>

        {/* Análise por Faixa de Preço */}
        <div className="bg-white rounded-lg shadow-md p-3 md:p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <PieChart className="w-5 h-5 text-purple-600" />
            Análise por Faixa de Preço
          </h3>
          <div className="grid grid-cols-3 gap-2 md:gap-4">
            <div className="text-center p-2 md:p-3 bg-green-50 rounded-lg border border-green-200">
              <div className="text-lg md:text-2xl font-bold text-green-600">
                {priceRanges.low}
              </div>
              <div className="text-xs md:text-sm text-green-700">Até R$ 10</div>
            </div>
            <div className="text-center p-2 md:p-3 bg-yellow-50 rounded-lg border border-yellow-200">
              <div className="text-lg md:text-2xl font-bold text-yellow-600">
                {priceRanges.medium}
              </div>
              <div className="text-xs md:text-sm text-yellow-700">
                R$ 10 - R$ 50
              </div>
            </div>
            <div className="text-center p-2 md:p-3 bg-red-50 rounded-lg border border-red-200">
              <div className="text-lg md:text-2xl font-bold text-red-600">
                {priceRanges.high}
              </div>
              <div className="text-xs md:text-sm text-red-700">
                Acima de R$ 50
              </div>
            </div>
          </div>
        </div>
        <div className="space-y-6">
      {/* Search Input */}
      <input
        type="text"
        placeholder="Pesquisar item..."
        className="w-full p-2 rounded border mb-4"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
      />

        {/* Tabela Principal */}
        
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="p-3 md:p-6 border-b border-gray-200">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <h2 className="text-lg md:text-xl font-semibold text-gray-800 flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-blue-600" />
                Lista de Compras
              </h2>
              

              {/* Filtros */}

              <div className="flex items-center gap-3">
                <Filter className="w-4 h-4 text-gray-500" />
                <select
                  value={filterStatus}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                    setFilterStatus(
                      e.target.value as "all" | "pending" | "purchased"
                    )
                  }
                  className="px-2 py-1 border border-gray-300 rounded-md text-xs md:text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="all">Todos os itens</option>
                  <option value="pending">Pendentes</option>
                  <option value="purchased">Comprados</option>
                </select>
              </div>
            </div>
          </div>

          {/* Tabela estilo Excel */}
          <div className="overflow-x-auto">
            <table className="w-full text-xs md:text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="w-8 md:w-12 px-1 md:px-4 py-2 md:py-3 text-left">
                    <button
                      onClick={() => {
                        const allPurchased = items.every(
                          (item) => item.purchased
                        );
                        handleToggleAll(!allPurchased);
                      }}
                      className={`flex items-center justify-center w-4 h-4 rounded border-2 transition-colors ${
                        items.every((item) => item.purchased)
                          ? "bg-green-500 border-green-500 text-white"
                          : "border-gray-300 hover:border-green-400"
                      }`}
                      title={
                        items.every((item) => item.purchased)
                          ? "Desmarcar todos"
                          : "Marcar todos"
                      }
                    >
                      {items.every((item) => item.purchased) && (
                        <Check className="w-2.5 h-2.5" />
                      )}
                    </button>
                  </th>

                  <th
                    className="px-2 md:px-4 py-2 md:py-3 text-left font-medium text-gray-700 cursor-pointer hover:bg-gray-100 transition-colors"
                    onClick={() => handleSort("name")}
                  >
                    <div className="flex items-center gap-2">
                      <span className="hidden md:inline">Item</span>
                      <span className="md:hidden">Nome</span>
                      {sortBy === "name" && (
                        <span className="text-blue-600">
                          {sortOrder === "asc" ? "↑" : "↓"}
                        </span>
                      )}
                    </div>
                  </th>
                  <th
                    className="px-1 md:px-4 py-2 md:py-3 text-center font-medium text-gray-700 cursor-pointer hover:bg-gray-100 transition-colors"
                    onClick={() => handleSort("quantity")}
                  >
                    <div className="flex items-center justify-center gap-2">
                      Qtd
                      {sortBy === "quantity" && (
                        <span className="text-blue-600">
                          {sortOrder === "asc" ? "↑" : "↓"}
                        </span>
                      )}
                    </div>
                  </th>
                  <th
                    className="px-1 md:px-4 py-2 md:py-3 text-right font-medium text-gray-700 cursor-pointer hover:bg-gray-100 transition-colors"
                    onClick={() => handleSort("price")}
                  >
                    <div className="flex items-center justify-end gap-2">
                      <span className="hidden md:inline">Preço Unit.</span>
                      <span className="md:hidden">Preço</span>
                      {sortBy === "price" && (
                        <span className="text-blue-600">
                          {sortOrder === "asc" ? "↑" : "↓"}
                        </span>
                      )}
                    </div>
                  </th>
                  <th
                    className="px-1 md:px-4 py-2 md:py-3 text-right font-medium text-gray-700 cursor-pointer hover:bg-gray-100 transition-colors"
                    onClick={() => handleSort("total")}
                  >
                    <div className="flex items-center justify-end gap-2">
                      Total
                      {sortBy === "total" && (
                        <span className="text-blue-600">
                          {sortOrder === "asc" ? "↑" : "↓"}
                        </span>
                      )}
                    </div>
                  </th>
                  <th className="hidden md:table-cell px-4 py-3 text-center font-medium text-gray-700">
                    Status
                  </th>
                  <th className="px-1 md:px-4 py-2 md:py-3 text-center font-medium text-gray-700">
                    <span className="hidden md:inline">Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {sortedItems?.map((item, index) => (
                  <tr
                    key={item.id}
                    className={`hover:bg-gray-50 transition-colors ${
                      item.purchased ? "bg-gray-50 opacity-75" : ""
                    } ${index % 2 === 0 ? "bg-white" : "bg-gray-25"}`}
                  >
                    <td className="px-1 md:px-4 py-2 md:py-3">
                      <button
                        onClick={() =>
                          handleTogglePurchased(item.id, item.purchased)
                        }
                        disabled={updatingItems.has(item.id)}
                        className={`flex items-center justify-center w-4 h-4 rounded border-2 transition-colors ${
                          item.purchased
                            ? "bg-green-500 border-green-500 text-white"
                            : "border-gray-300 hover:border-green-400"
                        }`}
                      >
                        {item.purchased && <Check className="w-2.5 h-2.5" />}
                      </button>
                    </td>
                    <td className="px-2 md:px-4 py-2 md:py-3">
                      <span
                        className={`font-medium ${
                          item.purchased
                            ? "line-through text-gray-500"
                            : "text-gray-900"
                        }`}
                      >
                        {item.item_name}
                      </span>
                    </td>
                    <td className="px-1 md:px-4 py-2 md:py-3 text-center">
                      {editingQuantity === item.id ? (
                        <div className="flex items-center justify-center gap-2">
                          <input
                            type="text"
                            value={editQuantity}
                            onChange={handleQuantityChange}
                            placeholder="1"
                            className="w-12 md:w-16 px-1 md:px-2 py-1 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500 text-center"
                            autoFocus
                          />
                          <button
                            onClick={() => handleSaveQuantity(item.id)}
                            className="text-green-600 hover:text-green-700 p-1 rounded transition-colors"
                            title="Salvar"
                          >
                            <Save className="w-3 h-3" />
                          </button>
                          <button
                            onClick={handleCancelQuantityEdit}
                            className="text-red-500 hover:text-red-600 p-1 rounded transition-colors"
                            title="Cancelar"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center gap-1 group">
                          <span
                            className={`${
                              item.purchased
                                ? "line-through text-gray-500"
                                : "text-gray-700"
                            }`}
                          >
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => handleQuantityEdit(item)}
                            className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-blue-600 p-1 rounded transition-all"
                            title="Editar quantidade"
                          >
                            <Edit3 className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </td>
                    <td className="px-1 md:px-4 py-2 md:py-3 text-right">
                      {editingPrice === item.id ? (
                        <div className="flex items-center justify-end gap-2">
                          <div className="relative">
                            <span className="absolute left-1 md:left-2 top-1/2 transform -translate-y-1/2 text-gray-500 text-xs">
                              R$
                            </span>
                            <input
                              type="text"
                              value={editPrice}
                              onChange={handlePriceChange}
                              placeholder="0,00"
                              className="w-16 md:w-24 pl-4 md:pl-6 pr-1 md:pr-2 py-1 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500 text-right"
                              autoFocus
                            />
                          </div>
                          <button
                            onClick={() => handleSavePrice(item.id)}
                            className="text-green-600 hover:text-green-700 p-1 rounded transition-colors"
                            title="Salvar"
                          >
                            <Save className="w-3 h-3" />
                          </button>
                          <button
                            onClick={handleCancelEdit}
                            className="text-red-500 hover:text-red-600 p-1 rounded transition-colors"
                            title="Cancelar"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-end gap-1 group">
                          <span
                            className={`${
                              item.purchased
                                ? "line-through text-gray-500"
                                : "text-gray-700"
                            }`}
                          >
                            {formatCurrency(item.price)}
                          </span>
                          <button
                            onClick={() => handlePriceEdit(item)}
                            className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-blue-600 p-1 rounded transition-all"
                            title="Editar preço"
                          >
                            <Edit3 className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </td>
                    <td className="px-1 md:px-4 py-2 md:py-3 text-right">
                      <span
                        className={`font-semibold ${
                          item.purchased
                            ? "line-through text-gray-500"
                            : "text-gray-900"
                        }`}
                      >
                        {formatCurrency(item.price * item.quantity)}
                      </span>
                    </td>
                    <td className="hidden md:table-cell px-4 py-3 text-center">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                          item.purchased
                            ? "bg-green-100 text-green-800"
                            : "bg-yellow-100 text-yellow-800"
                        }`}
                      >
                        {item.purchased ? "Comprado" : "Pendente"}
                      </span>
                    </td>
                    <td className="px-1 md:px-4 py-2 md:py-3 text-center">
                      {editingPrice !== item.id &&
                        editingQuantity !== item.id && (
                          <button
                            onClick={() => handleDeleteItem(item.id)}
                            className="text-red-500 hover:text-red-700 hover:bg-red-50 p-1 md:p-1.5 rounded transition-colors"
                            title="Remover item"
                          >
                            <Trash2 className="w-3 md:w-4 h-3 md:h-4" />
                          </button>
                        )}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-gray-50 border-t-2 border-gray-300">
                <tr className="font-semibold">
                  <td className="px-1 md:px-4 py-2 md:py-3"></td>
                  <td className="px-2 md:px-4 py-2 md:py-3 text-gray-800 text-xs md:text-sm">
                    TOTAL GERAL
                  </td>
                  <td className="px-1 md:px-4 py-2 md:py-3 text-center text-blue-600 text-sm md:text-base">
                    {totalItems}
                  </td>
                  <td className="px-1 md:px-4 py-2 md:py-3"></td>
                  <td className="px-1 md:px-4 py-2 md:py-3 text-right text-green-600 text-sm md:text-lg">
                    {formatCurrency(totalValue)}
                  </td>
                  <td className="hidden md:table-cell px-4 py-3"></td>
                  <td className="px-1 md:px-4 py-2 md:py-3"></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* Resumo Detalhado */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-6">
          <div className="bg-white rounded-lg shadow-md p-4 md:p-6">
            <h3 className="text-base md:text-lg font-semibold text-gray-800 mb-4">
              Resumo Financeiro
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center py-1 md:py-2 border-b border-gray-100">
                <span className="text-gray-600 text-sm md:text-base">
                  Itens Pendentes:
                </span>
                <span className="font-semibold text-orange-600 text-sm md:text-base">
                  {formatCurrency(pendingValue)}
                </span>
              </div>
              <div className="flex justify-between items-center py-1 md:py-2 border-b border-gray-100">
                <span className="text-gray-600 text-sm md:text-base">
                  Itens Comprados:
                </span>
                <span className="font-semibold text-green-600 text-sm md:text-base">
                  {formatCurrency(purchasedValue)}
                </span>
              </div>
              <div className="flex justify-between items-center py-1 md:py-2 border-t-2 border-gray-300">
                <span className="text-gray-800 font-semibold text-sm md:text-base">
                  Total Geral:
                </span>
                <span className="font-bold text-blue-600 text-base md:text-lg">
                  {formatCurrency(totalValue)}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-4 md:p-6">
            <h3 className="text-base md:text-lg font-semibold text-gray-800 mb-4">
              Estatísticas
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center py-1 md:py-2 border-b border-gray-100">
                <span className="text-gray-600 text-sm md:text-base">
                  Total de Itens:
                </span>
                <span className="font-semibold text-sm md:text-base">
                  {items.length}
                </span>
              </div>
              <div className="flex justify-between items-center py-1 md:py-2 border-b border-gray-100">
                <span className="text-gray-600 text-sm md:text-base">
                  Itens Comprados:
                </span>
                <span className="font-semibold text-green-600 text-sm md:text-base">
                  {purchasedItems.length}
                </span>
              </div>
              <div className="flex justify-between items-center py-1 md:py-2 border-b border-gray-100">
                <span className="text-gray-600 text-sm md:text-base">
                  Progresso:
                </span>
                <span className="font-semibold text-sm md:text-base">
                  {items.length > 0
                    ? Math.round((purchasedItems.length / items.length) * 100)
                    : 0}
                  %
                </span>
              </div>
              <div className="flex justify-between items-center py-1 md:py-2 border-t-2 border-gray-300">
                <span className="text-gray-600 text-sm md:text-base">
                  Preço Médio/Item:
                </span>
                <span className="font-semibold text-blue-600 text-sm md:text-base">
                  {formatCurrency(averageItemPrice)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}