import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import type { EmergencyContact } from '@/types/emergency';
import { toast } from 'sonner';

const LOCAL_STORAGE_KEY = 'guardian_emergency_contacts';

export const useEmergencyContacts = () => {
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [loading, setLoading] = useState(true);

  // Load from LocalStorage immediately (for offline support)
  useEffect(() => {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (saved) {
      setContacts(JSON.parse(saved));
      setLoading(false);
    }
  }, []);

  // Sync with Supabase
  const fetchContacts = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('contacts')
        .select('*')
        .eq('user_id', user.id);

      if (error) throw error;

      const mappedContacts: EmergencyContact[] = (data || []).map(c => ({
        id: c.id,
        name: c.name,
        phone: c.phone,
        relationship: c.relationship,
      }));

      setContacts(mappedContacts);
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(mappedContacts));
    } catch (e) {
      console.error('Error fetching contacts:', e);
      // If error (offline), we already have data from useEffect's local storage load
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchContacts();
  }, [fetchContacts]);

  const addContact = useCallback(async (contact: Omit<EmergencyContact, 'id'>) => {
    // Generate a temporary ID for local storage
    const tempId = crypto.randomUUID();
    const newContact: EmergencyContact = { ...contact, id: tempId };

    // Update local state immediately
    setContacts(prev => {
      const updated = [...prev, newContact];
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.success('Saved to local storage (Offline)');
        return newContact;
      }

      const { data, error } = await supabase
        .from('contacts')
        .insert({
          user_id: user.id,
          name: contact.name,
          phone: contact.phone,
          relationship: contact.relationship,
        })
        .select()
        .single();

      if (error) throw error;

      const finalContact: EmergencyContact = {
        id: data.id,
        name: data.name,
        phone: data.phone,
        relationship: data.relationship,
      };

      // Replace temp contact with real one from DB
      setContacts(prev => {
        const updated = prev.map(c => c.id === tempId ? finalContact : c);
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
        return updated;
      });

      toast.success('Contact synced to cloud');
      return finalContact;
    } catch (e: any) {
      console.error('Error adding contact to cloud:', e);
      toast.success('Saved locally (Sync pending)');
      return newContact;
    }
  }, []);

  const updateContact = useCallback(async (id: string, updates: Partial<EmergencyContact>) => {
    setContacts(prev => {
      const updated = prev.map(c => (c.id === id ? { ...c, ...updates } : c));
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });

    try {
      const dbUpdates: any = {};
      if (updates.name) dbUpdates.name = updates.name;
      if (updates.phone) dbUpdates.phone = updates.phone;
      if (updates.relationship) dbUpdates.relationship = updates.relationship;

      const { error } = await supabase
        .from('contacts')
        .update(dbUpdates)
        .eq('id', id);

      if (error) throw error;
    } catch (e) {
      console.error('Error updating contact in cloud:', e);
      toast.info('Update saved locally');
    }
  }, []);

  const deleteContact = useCallback(async (id: string) => {
    setContacts(prev => {
      const updated = prev.filter(c => c.id !== id);
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });

    try {
      const { error } = await supabase
        .from('contacts')
        .delete()
        .eq('id', id);

      if (error) throw error;
      toast.success('Contact removed');
    } catch (e) {
      console.error('Error deleting contact from cloud:', e);
      toast.success('Removed locally');
    }
  }, []);

  return {
    contacts,
    loading,
    addContact,
    updateContact,
    deleteContact,
    hasMinimumContacts: contacts.length >= 2,
  };
};
