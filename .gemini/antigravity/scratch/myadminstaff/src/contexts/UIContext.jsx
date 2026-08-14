import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const UIContext = createContext(null);

export const useUI = () => {
  const context = useContext(UIContext);
  if (!context) {
    throw new Error('useUI must be used within a UIProvider');
  }
  return context;
};

export const UIProvider = ({ children }) => {
  const [toast, setToast] = useState(null);
  const [confirmState, setConfirmState] = useState(null);
  const [promptState, setPromptState] = useState(null);

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const showConfirm = useCallback((message) => {
    return new Promise((resolve) => {
      setConfirmState({
        message,
        onConfirm: () => {
          setConfirmState(null);
          resolve(true);
        },
        onCancel: () => {
          setConfirmState(null);
          resolve(false);
        }
      });
    });
  }, []);

  const showPrompt = useCallback((title, message, placeholder, onSubmit) => {
    setPromptState({
      title,
      message,
      placeholder,
      onSubmit: (val) => {
        setPromptState(null);
        if (onSubmit) onSubmit(val);
      },
      onCancel: () => {
        setPromptState(null);
      }
    });
  }, []);

  return (
    <UIContext.Provider value={{ showToast, showConfirm, showPrompt }}>
      {children}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-4 right-4 z-50 flex items-center p-4 space-x-3 rounded-lg shadow-lg text-white bg-slate-800 transition-all">
          {toast.type === 'success' && <CheckCircle2 className="w-5 h-5 text-green-400" />}
          {toast.type === 'error' && <AlertCircle className="w-5 h-5 text-red-400" />}
          {toast.type === 'info' && <Info className="w-5 h-5 text-blue-400" />}
          <span className="font-medium text-sm">{toast.message}</span>
          <button onClick={() => setToast(null)} className="text-slate-400 hover:text-white transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Confirm */}
      {confirmState && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden">
            <div className="p-6">
              <div className="flex items-center justify-center w-12 h-12 rounded-full bg-blue-50 text-blue-600 mb-4 mx-auto">
                <Info className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-center text-slate-900 mb-2">Xác nhận</h3>
              <p className="text-slate-600 text-center text-sm">{confirmState.message}</p>
            </div>
            <div className="flex border-t border-slate-100">
              <button
                className="flex-1 px-4 py-3 text-slate-600 font-medium hover:bg-slate-50 transition-colors border-r border-slate-100"
                onClick={confirmState.onCancel}
              >
                Hủy
              </button>
              <button
                className="flex-1 px-4 py-3 text-blue-600 font-bold hover:bg-blue-50 transition-colors"
                onClick={confirmState.onConfirm}
              >
                Đồng ý
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Prompt */}
      {promptState && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-slate-900">{promptState.title}</h3>
              <button onClick={promptState.onCancel} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            {promptState.message && <p className="text-slate-600 text-sm mb-4">{promptState.message}</p>}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.target);
                promptState.onSubmit(formData.get('promptValue'));
              }}
            >
              <input
                name="promptValue"
                type="text"
                autoFocus
                placeholder={promptState.placeholder || ''}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg mb-6 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-lg transition-colors"
                  onClick={promptState.onCancel}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
                >
                  Xác nhận
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </UIContext.Provider>
  );
};
