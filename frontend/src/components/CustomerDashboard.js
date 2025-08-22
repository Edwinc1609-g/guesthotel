import React, { useState, useEffect } from 'react';
import { useAuth } from '../App';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { 
  Star, 
  Gift, 
  Calendar, 
  TrendingUp, 
  LogOut,
  Award,
  History,
  Crown,
  Zap
} from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';

const CustomerDashboard = () => {
  const { user, logout, API } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [customerData, setCustomerData] = useState(null);
  const [rewards, setRewards] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Modal states
  const [showRedeemModal, setShowRedeemModal] = useState(false);
  const [selectedReward, setSelectedReward] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Note: In a real implementation, we would have customer authentication
      // For now, we'll use the first customer as a demo
      const [customersRes, rewardsRes, transactionsRes] = await Promise.all([
        axios.get(`${API}/customers`),
        axios.get(`${API}/rewards`),
        axios.get(`${API}/transactions`)
      ]);
      
      // Get the first customer as demo (in real app, would be authenticated customer)
      const customer = customersRes.data[0];
      setCustomerData(customer);
      setRewards(rewardsRes.data);
      
      // Filter transactions for this customer
      const customerTransactions = transactionsRes.data.filter(
        t => t.customer_id === customer?.id
      );
      setTransactions(customerTransactions);
    } catch (error) {
      toast.error('Error al cargar los datos');
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRedeemReward = async () => {
    if (!selectedReward || !customerData) return;
    
    try {
      await axios.post(`${API}/rewards/redeem`, {
        customer_id: customerData.id,
        reward_id: selectedReward.id
      });
      toast.success('¡Premio canjeado exitosamente!');
      setShowRedeemModal(false);
      setSelectedReward(null);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al canjear premio');
    }
  };

  const getCustomerLevel = () => {
    if (!customerData) return 'Nuevo';
    
    if (customerData.total_nights >= 50) return 'Diamante';
    if (customerData.total_nights >= 25) return 'Oro';
    if (customerData.total_nights >= 10) return 'Plata';
    return 'Bronce';
  };

  const getLevelIcon = () => {
    const level = getCustomerLevel();
    switch (level) {
      case 'Diamante': return <Crown className="w-5 h-5 text-blue-600" />;
      case 'Oro': return <Award className="w-5 h-5 text-yellow-600" />;
      case 'Plata': return <Star className="w-5 h-5 text-gray-500" />;
      default: return <Zap className="w-5 h-5 text-orange-600" />;
    }
  };

  const getLevelColor = () => {
    const level = getCustomerLevel();
    switch (level) {
      case 'Diamante': return 'bg-blue-100 text-blue-800';
      case 'Oro': return 'bg-yellow-100 text-yellow-800';
      case 'Plata': return 'bg-gray-100 text-gray-800';
      default: return 'bg-orange-100 text-orange-800';
    }
  };

  const getNextLevelRequirement = () => {
    if (!customerData) return 0;
    
    const nights = customerData.total_nights;
    if (nights < 10) return 10 - nights;
    if (nights < 25) return 25 - nights;
    if (nights < 50) return 50 - nights;
    return 0;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando tu perfil...</p>
        </div>
      </div>
    );
  }

  if (!customerData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">No se encontraron datos</h1>
          <p className="text-gray-600">Por favor, contacta con recepción para registrarte en el programa.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center">
              <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center text-2xl font-bold mr-4">
                {customerData.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <h1 className="text-2xl font-bold">¡Hola, {customerData.name}!</h1>
                <div className="flex items-center mt-1">
                  {getLevelIcon()}
                  <span className="ml-2 text-blue-100">Nivel {getCustomerLevel()}</span>
                </div>
              </div>
            </div>
            <Button variant="secondary" onClick={logout}>
              <LogOut className="w-4 h-4 mr-2" />
              Cerrar Sesión
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="overview">Mi Perfil</TabsTrigger>
            <TabsTrigger value="rewards">Premios</TabsTrigger>
            <TabsTrigger value="history">Historial</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            {/* Points Overview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="col-span-1 md:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Star className="w-6 h-6 mr-2 text-yellow-500" />
                    Tus Puntos de Fidelidad
                  </CardTitle>
                  <CardDescription>
                    Acumula puntos por cada noche de estancia y canjéalos por increíbles premios
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <p className="text-4xl font-bold text-blue-600">{customerData.points}</p>
                      <p className="text-gray-600">Puntos disponibles</p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-semibold text-gray-900">{customerData.total_nights}</p>
                      <p className="text-gray-600">Noches totales</p>
                    </div>
                  </div>
                  
                  {/* Progress to next level */}
                  <div className="bg-gray-100 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-gray-700">Progreso al siguiente nivel</span>
                      <Badge className={getLevelColor()}>
                        {getCustomerLevel()}
                      </Badge>
                    </div>
                    {getNextLevelRequirement() > 0 ? (
                      <div>
                        <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
                          <div 
                            className="bg-blue-600 h-2 rounded-full" 
                            style={{
                              width: `${Math.min(100, (customerData.total_nights / (customerData.total_nights + getNextLevelRequirement())) * 100)}%`
                            }}
                          ></div>
                        </div>
                        <p className="text-sm text-gray-600">
                          Te faltan {getNextLevelRequirement()} noches para el siguiente nivel
                        </p>
                      </div>
                    ) : (
                      <p className="text-sm text-blue-600 font-medium">¡Has alcanzado el nivel máximo!</p>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <TrendingUp className="w-5 h-5 mr-2 text-green-600" />
                    Estadísticas
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Puntos ganados:</span>
                    <span className="font-semibold">
                      {transactions.filter(t => t.type === 'earn').reduce((sum, t) => sum + t.points, 0)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Puntos canjeados:</span>
                    <span className="font-semibold">
                      {transactions.filter(t => t.type === 'redeem').reduce((sum, t) => sum + t.points, 0)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Premios obtenidos:</span>
                    <span className="font-semibold">
                      {transactions.filter(t => t.type === 'redeem').length}
                    </span>
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t">
                    <span className="text-sm text-gray-600">Cliente desde:</span>
                    <span className="font-semibold text-sm">
                      {new Date(customerData.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Benefits by Level */}
            <Card>
              <CardHeader>
                <CardTitle>Beneficios por Nivel</CardTitle>
                <CardDescription>
                  Descubre los beneficios que obtienes según tu nivel de fidelidad
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="text-center p-4 rounded-lg border-2 border-orange-200 bg-orange-50">
                    <Zap className="w-8 h-8 text-orange-600 mx-auto mb-2" />
                    <h3 className="font-semibold text-orange-800">Bronce</h3>
                    <p className="text-sm text-orange-600">0-9 noches</p>
                    <p className="text-xs text-orange-600 mt-1">Puntos básicos</p>
                  </div>
                  
                  <div className="text-center p-4 rounded-lg border-2 border-gray-200 bg-gray-50">
                    <Star className="w-8 h-8 text-gray-500 mx-auto mb-2" />
                    <h3 className="font-semibold text-gray-800">Plata</h3>
                    <p className="text-sm text-gray-600">10-24 noches</p>
                    <p className="text-xs text-gray-600 mt-1">+20% puntos</p>
                  </div>
                  
                  <div className="text-center p-4 rounded-lg border-2 border-yellow-200 bg-yellow-50">
                    <Award className="w-8 h-8 text-yellow-600 mx-auto mb-2" />
                    <h3 className="font-semibold text-yellow-800">Oro</h3>
                    <p className="text-sm text-yellow-600">25-49 noches</p>
                    <p className="text-xs text-yellow-600 mt-1">+50% puntos</p>
                  </div>
                  
                  <div className="text-center p-4 rounded-lg border-2 border-blue-200 bg-blue-50">
                    <Crown className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                    <h3 className="font-semibold text-blue-800">Diamante</h3>
                    <p className="text-sm text-blue-600">50+ noches</p>
                    <p className="text-xs text-blue-600 mt-1">+100% puntos</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Rewards Tab */}
          <TabsContent value="rewards" className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Catálogo de Premios</h2>
                <p className="text-gray-600">Canjea tus puntos por increíbles recompensas</p>
              </div>
              <div className="text-right">
                <p className="text-lg font-semibold text-blue-600">{customerData.points} puntos</p>
                <p className="text-sm text-gray-600">disponibles</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {rewards.filter(r => r.active && r.stock > 0).map((reward) => (
                <Card key={reward.id} className={`relative overflow-hidden ${customerData.points >= reward.points_required ? 'border-blue-200 bg-blue-50/30' : 'opacity-75'}`}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center">
                        <Gift className="w-6 h-6 mr-2 text-blue-600" />
                        <CardTitle className="text-lg">{reward.name}</CardTitle>
                      </div>
                      {customerData.points >= reward.points_required && (
                        <Badge variant="default" className="bg-green-100 text-green-800">
                          ¡Disponible!
                        </Badge>
                      )}
                    </div>
                    <CardDescription className="text-sm">{reward.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">Puntos necesarios:</span>
                        <Badge variant="outline" className="text-lg font-bold">
                          {reward.points_required}
                        </Badge>
                      </div>
                      
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">Disponible:</span>
                        <Badge variant={reward.stock > 5 ? "default" : "destructive"}>
                          {reward.stock} unidades
                        </Badge>
                      </div>
                      
                      <div className="text-sm text-gray-600 bg-gray-50 p-2 rounded">
                        <strong>Condiciones:</strong> {reward.conditions}
                      </div>
                      
                      <Button
                        className="w-full"
                        disabled={customerData.points < reward.points_required || reward.stock === 0}
                        onClick={() => {
                          setSelectedReward(reward);
                          setShowRedeemModal(true);
                        }}
                      >
                        {customerData.points >= reward.points_required ? 'Canjear Premio' : `Necesitas ${reward.points_required - customerData.points} puntos más`}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Redeem Confirmation Modal */}
            <Dialog open={showRedeemModal} onOpenChange={setShowRedeemModal}>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Confirmar Canje de Premio</DialogTitle>
                  <DialogDescription>
                    ¿Estás seguro de que deseas canjear este premio?
                  </DialogDescription>
                </DialogHeader>
                {selectedReward && (
                  <div className="space-y-4">
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <h3 className="font-semibold text-lg">{selectedReward.name}</h3>
                      <p className="text-gray-600">{selectedReward.description}</p>
                      <p className="text-sm text-gray-600 mt-2">
                        <strong>Condiciones:</strong> {selectedReward.conditions}
                      </p>
                    </div>
                    
                    <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                      <span>Puntos a descontar:</span>
                      <span className="font-bold text-blue-600">{selectedReward.points_required} puntos</span>
                    </div>
                    
                    <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                      <span>Puntos restantes:</span>
                      <span className="font-bold text-green-600">
                        {customerData.points - selectedReward.points_required} puntos
                      </span>
                    </div>
                    
                    <div className="flex space-x-3">
                      <Button variant="outline" onClick={() => setShowRedeemModal(false)} className="flex-1">
                        Cancelar
                      </Button>
                      <Button onClick={handleRedeemReward} className="flex-1">
                        Confirmar Canje
                      </Button>
                    </div>
                  </div>
                )}
              </DialogContent>
            </Dialog>
          </TabsContent>

          {/* History Tab */}
          <TabsContent value="history" className="space-y-6">
            <div className="flex items-center">
              <History className="w-6 h-6 mr-2 text-blue-600" />
              <h2 className="text-2xl font-bold text-gray-900">Historial de Actividad</h2>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Todas tus Transacciones</CardTitle>
                <CardDescription>
                  Revisa todos los puntos ganados y premios canjeados
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {transactions.length > 0 ? transactions.map((transaction) => (
                    <div key={transaction.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                          transaction.type === 'earn' ? 'bg-green-100' : 'bg-red-100'
                        }`}>
                          {transaction.type === 'earn' ? 
                            <TrendingUp className="w-5 h-5 text-green-600" /> : 
                            <Gift className="w-5 h-5 text-red-600" />
                          }
                        </div>
                        <div className="ml-4">
                          <p className="font-medium text-gray-900">{transaction.description}</p>
                          <p className="text-sm text-gray-600">
                            {new Date(transaction.date).toLocaleDateString()} a las {new Date(transaction.date).toLocaleTimeString()}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge variant={transaction.type === 'earn' ? 'default' : 'destructive'} className="mb-1">
                          {transaction.type === 'earn' ? '+' : '-'}{transaction.points} pts
                        </Badge>
                        <p className="text-xs text-gray-600">
                          {transaction.type === 'earn' ? 'Puntos ganados' : 'Puntos canjeados'}
                        </p>
                      </div>
                    </div>
                  )) : (
                    <div className="text-center py-8">
                      <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-600">No tienes transacciones aún</p>
                      <p className="text-sm text-gray-500">¡Haz tu primera estancia para empezar a acumular puntos!</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default CustomerDashboard;