import React, { useState, useEffect } from 'react';
import { useAuth } from '../App';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { 
  UserPlus, 
  Award, 
  Gift, 
  LogOut, 
  Plus,
  Search,
  Star,
  Calendar,
  Phone,
  Mail,
  MapPin
} from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';

const ReceptionistDashboard = () => {
  const { user, logout, API } = useAuth();
  const [activeTab, setActiveTab] = useState('customers');
  const [customers, setCustomers] = useState([]);
  const [rewards, setRewards] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal states
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [showPointsModal, setShowPointsModal] = useState(false);
  const [showRedeemModal, setShowRedeemModal] = useState(false);
  
  // Form states
  const [customerForm, setCustomerForm] = useState({
    name: '',
    email: '',
    phone: ''
  });
  
  const [pointsForm, setPointsForm] = useState({
    customer_id: '',
    nights: '',
    description: ''
  });
  
  const [redeemForm, setRedeemForm] = useState({
    customer_id: '',
    reward_id: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [customersRes, rewardsRes, transactionsRes] = await Promise.all([
        axios.get(`${API}/customers`),
        axios.get(`${API}/rewards`),
        axios.get(`${API}/transactions`)
      ]);
      
      setCustomers(customersRes.data);
      setRewards(rewardsRes.data);
      setTransactions(transactionsRes.data);
    } catch (error) {
      toast.error('Error al cargar los datos');
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCustomer = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/customers`, customerForm);
      toast.success('Cliente registrado exitosamente');
      setShowCustomerModal(false);
      setCustomerForm({ name: '', email: '', phone: '' });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al registrar cliente');
    }
  };

  const handleAssignPoints = async (e) => {
    e.preventDefault();
    try {
      const assignmentData = {
        ...pointsForm,
        nights: parseInt(pointsForm.nights)
      };
      await axios.post(`${API}/customers/assign-points`, assignmentData);
      toast.success('Puntos asignados exitosamente');
      setShowPointsModal(false);
      setPointsForm({ customer_id: '', nights: '', description: '' });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al asignar puntos');
    }
  };

  const handleRedeemReward = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/rewards/redeem`, redeemForm);
      toast.success('Premio canjeado exitosamente');
      setShowRedeemModal(false);
      setRedeemForm({ customer_id: '', reward_id: '' });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al canjear premio');
    }
  };

  const filteredCustomers = customers.filter(customer =>
    customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    customer.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center">
              <div className="w-8 h-8 bg-gradient-to-br from-green-600 to-emerald-600 rounded-lg flex items-center justify-center mr-3">
                <UserPlus className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Panel de Recepcionista</h1>
                <p className="text-sm text-gray-600">Bienvenido, {user.username}</p>
              </div>
            </div>
            <Button variant="outline" onClick={logout}>
              <LogOut className="w-4 h-4 mr-2" />
              Cerrar Sesión
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="customers">Clientes</TabsTrigger>
            <TabsTrigger value="points">Asignar Puntos</TabsTrigger>
            <TabsTrigger value="rewards">Canjear Premios</TabsTrigger>
            <TabsTrigger value="history">Historial</TabsTrigger>
          </TabsList>

          {/* Customers Tab */}
          <TabsContent value="customers" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold text-gray-900">Gestión de Clientes</h2>
              <Dialog open={showCustomerModal} onOpenChange={setShowCustomerModal}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Registrar Cliente
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Registrar Nuevo Cliente</DialogTitle>
                    <DialogDescription>
                      Registra un nuevo huésped en el sistema de fidelización.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleCreateCustomer} className="space-y-4">
                    <div>
                      <Label htmlFor="name">Nombre Completo</Label>
                      <Input
                        id="name"
                        value={customerForm.name}
                        onChange={(e) => setCustomerForm({...customerForm, name: e.target.value})}
                        placeholder="Ej: Juan Pérez"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        value={customerForm.email}
                        onChange={(e) => setCustomerForm({...customerForm, email: e.target.value})}
                        placeholder="juan@email.com"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="phone">Teléfono</Label>
                      <Input
                        id="phone"
                        value={customerForm.phone}
                        onChange={(e) => setCustomerForm({...customerForm, phone: e.target.value})}
                        placeholder="+34 123 456 789"
                        required
                      />
                    </div>
                    <Button type="submit" className="w-full">
                      Registrar Cliente
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

            {/* Search Bar */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Buscar clientes por nombre o email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Customers Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredCustomers.map((customer) => (
                <Card key={customer.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
                          {customer.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="ml-3">
                          <CardTitle className="text-lg">{customer.name}</CardTitle>
                          <CardDescription className="flex items-center">
                            <Star className="w-4 h-4 mr-1 text-yellow-500" />
                            {customer.points} puntos
                          </CardDescription>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div className="flex items-center text-sm text-gray-600">
                        <Mail className="w-4 h-4 mr-2" />
                        {customer.email}
                      </div>
                      <div className="flex items-center text-sm text-gray-600">
                        <Phone className="w-4 h-4 mr-2" />
                        {customer.phone}
                      </div>
                      <div className="flex items-center text-sm text-gray-600">
                        <Calendar className="w-4 h-4 mr-2" />
                        {customer.total_nights} noches totales
                      </div>
                    </div>
                    <div className="mt-4 pt-4 border-t">
                      <Badge variant="secondary" className="w-full justify-center">
                        Cliente {customer.total_nights >= 10 ? 'VIP' : 'Regular'}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Points Tab */}
          <TabsContent value="points" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold text-gray-900">Asignar Puntos por Estancia</h2>
              <Dialog open={showPointsModal} onOpenChange={setShowPointsModal}>
                <DialogTrigger asChild>
                  <Button>
                    <Award className="w-4 h-4 mr-2" />
                    Asignar Puntos
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Asignar Puntos a Cliente</DialogTitle>
                    <DialogDescription>
                      Asigna puntos basados en el número de noches de la estancia.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleAssignPoints} className="space-y-4">
                    <div>
                      <Label htmlFor="customer_select">Seleccionar Cliente</Label>
                      <Select value={pointsForm.customer_id} onValueChange={(value) => setPointsForm({...pointsForm, customer_id: value})}>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecciona un cliente" />
                        </SelectTrigger>
                        <SelectContent>
                          {customers.map((customer) => (
                            <SelectItem key={customer.id} value={customer.id}>
                              {customer.name} ({customer.points} pts)
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="nights">Número de Noches</Label>
                      <Input
                        id="nights"
                        type="number"
                        min="1"
                        value={pointsForm.nights}
                        onChange={(e) => setPointsForm({...pointsForm, nights: e.target.value})}
                        placeholder="Ej: 3"
                        required
                      />
                      <p className="text-sm text-gray-600 mt-1">
                        Se asignarán {pointsForm.nights ? pointsForm.nights * 10 : 0} puntos (10 puntos por noche)
                      </p>
                    </div>
                    <div>
                      <Label htmlFor="description">Descripción de la Estancia</Label>
                      <Input
                        id="description"
                        value={pointsForm.description}
                        onChange={(e) => setPointsForm({...pointsForm, description: e.target.value})}
                        placeholder="Ej: Estancia Suite Presidencial"
                        required
                      />
                    </div>
                    <Button type="submit" className="w-full">
                      Asignar Puntos
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <Award className="w-6 h-6 text-blue-600" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600">Total Puntos Asignados Hoy</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {transactions
                          .filter(t => t.type === 'earn' && new Date(t.date).toDateString() === new Date().toDateString())
                          .reduce((sum, t) => sum + t.points, 0)
                        }
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center">
                    <div className="p-2 bg-green-100 rounded-lg">
                      <Calendar className="w-6 h-6 text-green-600" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600">Estancias Procesadas Hoy</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {transactions
                          .filter(t => t.type === 'earn' && new Date(t.date).toDateString() === new Date().toDateString())
                          .length
                        }
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center">
                    <div className="p-2 bg-purple-100 rounded-lg">
                      <Star className="w-6 h-6 text-purple-600" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600">Clientes Atendidos</p>
                      <p className="text-2xl font-bold text-gray-900">{customers.length}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Recent Points Assignments */}
            <Card>
              <CardHeader>
                <CardTitle>Últimas Asignaciones de Puntos</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {transactions
                    .filter(t => t.type === 'earn')
                    .slice(0, 5)
                    .map((transaction) => {
                      const customer = customers.find(c => c.id === transaction.customer_id);
                      return (
                        <div key={transaction.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <div className="flex items-center">
                            <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center text-white font-bold">
                              {customer?.name?.charAt(0).toUpperCase() || '?'}
                            </div>
                            <div className="ml-3">
                              <p className="font-medium text-gray-900">{customer?.name || 'Cliente no encontrado'}</p>
                              <p className="text-sm text-gray-600">{transaction.description}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <Badge variant="default">+{transaction.points} pts</Badge>
                            <p className="text-xs text-gray-600 mt-1">
                              {new Date(transaction.date).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Rewards Tab */}
          <TabsContent value="rewards" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold text-gray-900">Canjear Premios</h2>
              <Dialog open={showRedeemModal} onOpenChange={setShowRedeemModal}>
                <DialogTrigger asChild>
                  <Button>
                    <Gift className="w-4 h-4 mr-2" />
                    Canjear Premio
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Canjear Premio para Cliente</DialogTitle>
                    <DialogDescription>
                      Selecciona el cliente y el premio que desea canjear.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleRedeemReward} className="space-y-4">
                    <div>
                      <Label htmlFor="customer_redeem">Seleccionar Cliente</Label>
                      <Select value={redeemForm.customer_id} onValueChange={(value) => setRedeemForm({...redeemForm, customer_id: value})}>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecciona un cliente" />
                        </SelectTrigger>
                        <SelectContent>
                          {customers.map((customer) => (
                            <SelectItem key={customer.id} value={customer.id}>
                              {customer.name} ({customer.points} pts)
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="reward_select">Seleccionar Premio</Label>
                      <Select value={redeemForm.reward_id} onValueChange={(value) => setRedeemForm({...redeemForm, reward_id: value})}>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecciona un premio" />
                        </SelectTrigger>
                        <SelectContent>
                          {rewards.filter(r => r.stock > 0).map((reward) => (
                            <SelectItem key={reward.id} value={reward.id}>
                              {reward.name} ({reward.points_required} pts) - Stock: {reward.stock}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <Button type="submit" className="w-full">
                      Canjear Premio
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

            {/* Available Rewards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {rewards.filter(r => r.active && r.stock > 0).map((reward) => (
                <Card key={reward.id} className="border">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center">
                      <Gift className="w-5 h-5 mr-2 text-blue-600" />
                      {reward.name}
                    </CardTitle>
                    <CardDescription>{reward.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">Puntos necesarios:</span>
                        <Badge variant="outline">{reward.points_required} pts</Badge>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">Stock disponible:</span>
                        <Badge variant={reward.stock > 5 ? "default" : "destructive"}>
                          {reward.stock}
                        </Badge>
                      </div>
                      <div className="text-sm text-gray-600">
                        <strong>Condiciones:</strong> {reward.conditions}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* History Tab */}
          <TabsContent value="history" className="space-y-6">
            <h2 className="text-2xl font-bold text-gray-900">Historial de Transacciones</h2>
            
            <Card>
              <CardContent className="p-6">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-3 px-4 font-medium text-gray-900">Cliente</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-900">Descripción</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-900">Puntos</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-900">Tipo</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-900">Fecha</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.slice(0, 20).map((transaction) => {
                        const customer = customers.find(c => c.id === transaction.customer_id);
                        return (
                          <tr key={transaction.id} className="border-b hover:bg-gray-50">
                            <td className="py-3 px-4 font-medium">
                              {customer?.name || 'Cliente no encontrado'}
                            </td>
                            <td className="py-3 px-4 text-gray-600">{transaction.description}</td>
                            <td className="py-3 px-4 font-medium">
                              {transaction.type === 'earn' ? '+' : '-'}{transaction.points}
                            </td>
                            <td className="py-3 px-4">
                              <Badge variant={transaction.type === 'earn' ? 'default' : 'destructive'}>
                                {transaction.type === 'earn' ? 'Ganados' : 'Canjeados'}
                              </Badge>
                            </td>
                            <td className="py-3 px-4 text-gray-600">
                              {new Date(transaction.date).toLocaleDateString()}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default ReceptionistDashboard;