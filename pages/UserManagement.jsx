import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { createPageUrl } from '@/utils';
import Sidebar from '@/components/notebook/Sidebar';
import { 
  Users, 
  Mail, 
  Shield, 
  User,
  Calendar
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { de } from 'date-fns/locale';

export default function UserManagement() {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    base44.auth.me().then(setCurrentUser).catch(() => {
      navigate(createPageUrl('Dashboard'));
    });
  }, [navigate]);

  const { data: notebooks = [] } = useQuery({
    queryKey: ['notebooks'],
    queryFn: () => base44.entities.Notebook.list('-updated_date'),
  });

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: () => base44.entities.User.list('-created_date'),
    enabled: currentUser?.role === 'admin',
  });

  const handleSelectNotebook = (notebook) => {
    navigate(createPageUrl('Editor') + `?id=${notebook.id}`);
  };

  if (currentUser && currentUser.role !== 'admin') {
    return (
      <div className="flex h-screen bg-gray-50 items-center justify-center">
        <div className="text-center">
          <Shield className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h1 className="text-xl font-bold text-gray-700">Zugriff verweigert</h1>
          <p className="text-gray-500 mt-2">Sie haben keine Berechtigung für diese Seite.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar
        notebooks={notebooks}
        selectedNotebook={null}
        onSelectNotebook={handleSelectNotebook}
        onCreateNotebook={() => {}}
        isAdmin={currentUser?.role === 'admin'}
        currentPage="UserManagement"
      />

      <main className="flex-1 overflow-y-auto p-8">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-3">
              <Users className="w-7 h-7" />
              Benutzerverwaltung
            </h1>
            <p className="text-gray-500 mt-1">Verwalten Sie die Benutzer Ihrer Anwendung</p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
            <div className="bg-white border border-gray-200 rounded-lg p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 font-medium">Gesamt Benutzer</p>
                  <p className="text-3xl font-bold text-gray-800 mt-1">{users.length}</p>
                </div>
                <div className="p-3 rounded-xl bg-blue-100">
                  <Users className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </div>
            <div className="bg-white border border-gray-200 rounded-lg p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 font-medium">Administratoren</p>
                  <p className="text-3xl font-bold text-gray-800 mt-1">
                    {users.filter(u => u.role === 'admin').length}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-purple-100">
                  <Shield className="w-6 h-6 text-purple-600" />
                </div>
              </div>
            </div>
            <div className="bg-white border border-gray-200 rounded-lg p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 font-medium">Standard Benutzer</p>
                  <p className="text-3xl font-bold text-gray-800 mt-1">
                    {users.filter(u => u.role === 'user').length}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-green-100">
                  <User className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </div>
          </div>

          {/* User List */}
          <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
            <div className="p-4 border-b border-gray-100">
              <h2 className="font-bold text-gray-800">Alle Benutzer</h2>
            </div>
            
            {isLoading ? (
              <div className="p-8 text-center">
                <div className="animate-spin w-8 h-8 border-2 border-gray-300 border-t-gray-600 rounded-full mx-auto"></div>
                <p className="text-gray-500 mt-3">Lade Benutzer...</p>
              </div>
            ) : users.length === 0 ? (
              <div className="p-8 text-center">
                <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">Keine Benutzer gefunden</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        Benutzer
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        E-Mail
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        Rolle
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        Erstellt am
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {users.map(user => (
                      <tr key={user.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-[#FFED00] flex items-center justify-center">
                              <span className="font-bold text-gray-700">
                                {(user.full_name || user.email || '?')[0].toUpperCase()}
                              </span>
                            </div>
                            <span className="font-medium text-gray-800">
                              {user.full_name || 'Unbenannt'}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-2 text-gray-600">
                            <Mail className="w-4 h-4 text-gray-400" />
                            {user.email}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {user.role === 'admin' ? (
                            <Badge className="bg-purple-100 text-purple-700 hover:bg-purple-100">
                              <Shield className="w-3 h-3 mr-1" />
                              Administrator
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="bg-gray-100 text-gray-600">
                              <User className="w-3 h-3 mr-1" />
                              Benutzer
                            </Badge>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-gray-500 text-sm">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-gray-400" />
                            {user.created_date 
                              ? format(new Date(user.created_date), 'dd. MMM yyyy', { locale: de })
                              : '-'
                            }
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <p className="text-xs text-gray-400 mt-4 text-center">
            Um neue Benutzer hinzuzufügen, nutzen Sie bitte die Einladungsfunktion in den App-Einstellungen.
          </p>
        </div>
      </main>
    </div>
  );
}