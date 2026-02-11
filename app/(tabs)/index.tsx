import { Image } from 'expo-image';
import { 
  StyleSheet, 
  View, 
  TextInput, 
  TouchableOpacity, 
  ScrollView, 
  FlatList,
  Animated,
  Easing,
  Alert
} from 'react-native';
import { useState, useRef, useEffect, useMemo } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Feather } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { ThemedText } from '@/components/themed-text';

interface Note {
  id: string;
  title: string;
  content: string;
  date: string;
  color: string;
  isFavorite: boolean;
}

export default function NotesScreen() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [showFavorites, setShowFavorites] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  
  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;
  const fabAnim = useRef(new Animated.Value(0)).current;

  // Couleurs des notes
  const noteColors = useMemo(() => [
    '#FFEAD2', // Jaune pastel
    '#FFD9D9', // Rose pastel
    '#D9E6F2', // Bleu pastel
    '#E0F2D9', // Vert pastel
    '#F2E0D9', // Pêche pastel
    '#E6D9F2', // Violet pastel
  ], []);

  // ✅ FILTRAGE CORRIGÉ - avec recherche fonctionnelle
  const filteredNotes = useMemo(() => {
    let filtered = [...notes];
    
    // Filtrer par favoris
    if (showFavorites) {
      filtered = filtered.filter(note => note.isFavorite === true);
    }
    
    // Filtrer par recherche
    if (searchQuery.trim() !== '') {
      filtered = filtered.filter(note =>
        note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        note.content.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    // Trier par date (plus récent d'abord)
    filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    
    return filtered;
  }, [notes, showFavorites, searchQuery]);

  // Charger les notes au montage
  useEffect(() => {
    loadNotes();
    
    // Animation d'entrée
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
        easing: Easing.out(Easing.cubic),
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
        easing: Easing.elastic(1.1),
      }),
      Animated.timing(fabAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
        easing: Easing.elastic(1.2),
      }),
    ]).start();
  }, []);

  // Sauvegarder les notes
  const saveNotes = async (updatedNotes: Note[]) => {
    try {
      await AsyncStorage.setItem('notes', JSON.stringify(updatedNotes));
      setNotes(updatedNotes);
    } catch (error) {
      console.error('Erreur lors de la sauvegarde:', error);
    }
  };

  // Charger les notes
  const loadNotes = async () => {
    try {
      const savedNotes = await AsyncStorage.getItem('notes');
      if (savedNotes) {
        setNotes(JSON.parse(savedNotes));
      }
    } catch (error) {
      console.error('Erreur lors du chargement:', error);
    }
  };

  // Créer une nouvelle note
  const createNote = () => {
    const newNote: Note = {
      id: Date.now().toString(),
      title: 'Nouvelle note',
      content: '',
      date: new Date().toISOString(),
      color: noteColors[Math.floor(Math.random() * noteColors.length)],
      isFavorite: false,
    };
    
    const updatedNotes = [newNote, ...notes];
    saveNotes(updatedNotes);
    
    // Ouvrir la note en édition
    setSelectedNote(newNote);
    setIsEditing(true);
    setEditTitle(newNote.title);
    setEditContent(newNote.content);
  };

  // Sauvegarder la note éditée
  const saveNote = () => {
    if (!selectedNote) return;
    
    const updatedNotes = notes.map(note =>
      note.id === selectedNote.id
        ? {
            ...note,
            title: editTitle.trim() || 'Sans titre',
            content: editContent,
            date: new Date().toISOString(),
          }
        : note
    );
    
    saveNotes(updatedNotes);
    setIsEditing(false);
    setSelectedNote(null);
  };

  // Supprimer une note
  const deleteNote = (noteId: string) => {
    Alert.alert(
      'Supprimer la note',
      'Êtes-vous sûr de vouloir supprimer cette note ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => {
            const updatedNotes = notes.filter(note => note.id !== noteId);
            saveNotes(updatedNotes);
            if (selectedNote?.id === noteId) {
              setSelectedNote(null);
              setIsEditing(false);
            }
          },
        },
      ]
    );
  };

  // ✅ CORRIGÉ - Basculement favori avec affichage étoile
  const toggleFavorite = (noteId: string) => {
    const updatedNotes = notes.map(note =>
      note.id === noteId
        ? { ...note, isFavorite: !note.isFavorite }
        : note
    );
    saveNotes(updatedNotes);
  };

  // Dupliquer une note
  const duplicateNote = (note: Note) => {
    const newNote: Note = {
      ...note,
      id: Date.now().toString(),
      title: `${note.title} (copie)`,
      date: new Date().toISOString(),
    };
    
    const updatedNotes = [newNote, ...notes];
    saveNotes(updatedNotes);
  };

  // Formater la date
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      return `Aujourd'hui, ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
    } else if (diffDays === 1) {
      return 'Hier';
    } else if (diffDays < 7) {
      return `Il y a ${diffDays} jours`;
    } else {
      return date.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
    }
  };

  // ✅ CORRIGÉ - Rendu grille avec étoile qui fonctionne
  const renderGridNote = ({ item }: { item: Note }) => (
    <TouchableOpacity
      style={[styles.gridNoteCard, { backgroundColor: item.color }]}
      onPress={() => {
        setSelectedNote(item);
        setIsEditing(false);
        setEditTitle(item.title);
        setEditContent(item.content);
      }}
      activeOpacity={0.9}
    >
      <View style={styles.gridNoteHeader}>
        <ThemedText style={styles.gridNoteTitle} numberOfLines={1}>
          {item.title}
        </ThemedText>
        <TouchableOpacity
          onPress={(e) => {
            e.stopPropagation();
            toggleFavorite(item.id);
          }}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Feather
            name={item.isFavorite ? 'star' : 'star'}
            size={18}
            color={item.isFavorite ? '#FFB800' : '#141622'}
            style={item.isFavorite ? styles.favoriteIconActive : styles.favoriteIcon}
          />
        </TouchableOpacity>
      </View>
      
      <ThemedText style={styles.gridNoteContent} numberOfLines={3}>
        {item.content || 'Note vide...'}
      </ThemedText>
      
      <View style={styles.gridNoteFooter}>
        <ThemedText style={styles.gridNoteDate}>
          {formatDate(item.date)}
        </ThemedText>
        <View style={styles.gridNoteActions}>
          <TouchableOpacity
            onPress={(e) => {
              e.stopPropagation();
              duplicateNote(item);
            }}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Feather name="copy" size={14} color="#666" />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );

  // ✅ CORRIGÉ - Rendu liste avec étoile qui fonctionne
  const renderListItem = ({ item }: { item: Note }) => (
    <TouchableOpacity
      style={styles.listNoteCard}
      onPress={() => {
        setSelectedNote(item);
        setIsEditing(false);
        setEditTitle(item.title);
        setEditContent(item.content);
      }}
      activeOpacity={0.7}
    >
      <View style={[styles.listNoteColor, { backgroundColor: item.color }]} />
      <View style={styles.listNoteContent}>
        <View style={styles.listNoteHeader}>
          <ThemedText style={styles.listNoteTitle} numberOfLines={1}>
            {item.title}
          </ThemedText>
          <TouchableOpacity
            onPress={(e) => {
              e.stopPropagation();
              toggleFavorite(item.id);
            }}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Feather
              name={item.isFavorite ? 'star' : 'star'}
              size={18}
              color={item.isFavorite ? '#FFB800' : '#666'}
            />
          </TouchableOpacity>
        </View>
        
        <ThemedText style={styles.listNotePreview} numberOfLines={2}>
          {item.content || 'Note vide...'}
        </ThemedText>
        
        <View style={styles.listNoteFooter}>
          <ThemedText style={styles.listNoteDate}>
            {formatDate(item.date)}
          </ThemedText>
          <View style={styles.listNoteActions}>
            <TouchableOpacity
              onPress={(e) => {
                e.stopPropagation();
                duplicateNote(item);
              }}
              style={styles.listNoteAction}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Feather name="copy" size={14} color="#666" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={(e) => {
                e.stopPropagation();
                deleteNote(item.id);
              }}
              style={styles.listNoteAction}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Feather name="trash-2" size={14} color="#d30d0d" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );

  // Rendu de la vue détaillée d'une note
  const renderNoteDetail = () => {
    if (!selectedNote) return null;
    
    return (
      <Animated.View style={[styles.noteDetail, { opacity: fadeAnim }]}>
        <View style={styles.noteDetailHeader}>
          <TouchableOpacity
            onPress={() => {
              setSelectedNote(null);
              setIsEditing(false);
            }}
            style={styles.noteDetailBack}
          >
            <Feather name="arrow-left" size={24} color="#141622" />
          </TouchableOpacity>
          
          <View style={styles.noteDetailActions}>
            <TouchableOpacity
              onPress={() => toggleFavorite(selectedNote.id)}
              style={styles.noteDetailAction}
            >
              <Feather
                name={selectedNote.isFavorite ? 'star' : 'star'}
                size={22}
                color={selectedNote.isFavorite ? '#FFB800' : '#666'}
              />
            </TouchableOpacity>
            
            {!isEditing && (
              <TouchableOpacity
                onPress={() => setIsEditing(true)}
                style={styles.noteDetailAction}
              >
                <Feather name="edit-2" size={22} color="#666" />
              </TouchableOpacity>
            )}
            
            <TouchableOpacity
              onPress={() => deleteNote(selectedNote.id)}
              style={styles.noteDetailAction}
            >
              <Feather name="trash-2" size={22} color="#d30d0d" />
            </TouchableOpacity>
          </View>
        </View>
        
        {isEditing ? (
          <View style={styles.noteEdit}>
            <TextInput
              style={styles.noteTitleInput}
              placeholder="Titre"
              placeholderTextColor="#999"
              value={editTitle}
              onChangeText={setEditTitle}
              selectionColor="#d30d0d"
            />
            <TextInput
              style={styles.noteContentInput}
              placeholder="Commencez à écrire..."
              placeholderTextColor="#999"
              value={editContent}
              onChangeText={setEditContent}
              multiline
              textAlignVertical="top"
              selectionColor="#d30d0d"
            />
            
            <View style={styles.noteEditFooter}>
              <TouchableOpacity
                onPress={() => {
                  setIsEditing(false);
                  setEditTitle(selectedNote.title);
                  setEditContent(selectedNote.content);
                }}
                style={styles.cancelButton}
              >
                <ThemedText style={styles.cancelButtonText}>
                  Annuler
                </ThemedText>
              </TouchableOpacity>
              
              <TouchableOpacity
                onPress={saveNote}
                style={styles.saveButton}
              >
                <LinearGradient
                  colors={['#d30d0d', '#b00a0a']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.saveGradient}
                >
                  <ThemedText style={styles.saveButtonText}>
                    Enregistrer
                  </ThemedText>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.noteView}>
            <ThemedText style={styles.noteViewTitle}>
              {selectedNote.title}
            </ThemedText>
            <ThemedText style={styles.noteViewDate}>
              {formatDate(selectedNote.date)}
            </ThemedText>
            <ScrollView style={styles.noteViewContent}>
              <ThemedText style={styles.noteViewText}>
                {selectedNote.content || 'Note vide...'}
              </ThemedText>
            </ScrollView>
          </View>
        )}
      </Animated.View>
    );
  };

  // Rendu de la liste des notes
  const renderNoteList = () => (
    <Animated.View style={[styles.noteList, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
      {/* En-tête */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <ThemedText style={styles.title}>Bloc-Notes</ThemedText>
          <View style={styles.headerActions}>
            <TouchableOpacity
              onPress={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
              style={styles.headerButton}
            >
              <Feather
                name={viewMode === 'grid' ? 'list' : 'grid'}
                size={22}
                color="#141622"
              />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setShowFavorites(!showFavorites)}
              style={[styles.headerButton, showFavorites && styles.headerButtonActive]}
            >
              <Feather
                name="star"
                size={22}
                color={showFavorites ? '#FFB800' : '#141622'}
              />
            </TouchableOpacity>
          </View>
        </View>
        
        {/* ✅ BARRE DE RECHERCHE AMÉLIORÉE */}
        <View style={styles.searchContainer}>
          <Feather name="search" size={18} color="#999" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Rechercher une note par titre ou contenu..."
            placeholderTextColor="#999"
            value={searchQuery}
            onChangeText={setSearchQuery}
            selectionColor="#d30d0d"
            returnKeyType="search"
            autoCapitalize="none"
            autoCorrect={false}
          />
          {searchQuery !== '' && (
            <TouchableOpacity
              onPress={() => setSearchQuery('')}
              style={styles.clearButton}
            >
              <Feather name="x-circle" size={18} color="#999" />
            </TouchableOpacity>
          )}
        </View>
        
        {/* Statistiques */}
        <View style={styles.stats}>
          <ThemedText style={styles.statsText}>
            {filteredNotes.length} note{filteredNotes.length !== 1 ? 's' : ''}
            {showFavorites && ' favorites'}
            {searchQuery !== '' && ` • Recherche: "${searchQuery}"`}
          </ThemedText>
        </View>
      </View>
      
      {/* Liste des notes */}
      {filteredNotes.length > 0 ? (
        viewMode === 'grid' ? (
          <FlatList
            data={filteredNotes}
            renderItem={renderGridNote}
            keyExtractor={item => item.id}
            numColumns={2}
            columnWrapperStyle={styles.gridColumnWrapper}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.notesGrid}
            key={viewMode}
          />
        ) : (
          <FlatList
            data={filteredNotes}
            renderItem={renderListItem}
            keyExtractor={item => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.notesList}
            key={viewMode}
          />
        )
      ) : (
        <View style={styles.emptyState}>
          <Feather 
            name={searchQuery !== '' ? 'search' : showFavorites ? 'star' : 'file-text'} 
            size={64} 
            color="#DDD" 
          />
          <ThemedText style={styles.emptyStateTitle}>
            {searchQuery !== '' 
              ? 'Aucun résultat' 
              : showFavorites 
                ? 'Aucun favori' 
                : 'Aucune note'}
          </ThemedText>
          <ThemedText style={styles.emptyStateText}>
            {searchQuery !== ''
              ? `Aucune note ne correspond à "${searchQuery}"`
              : showFavorites
                ? 'Marquez vos notes importantes avec une étoile'
                : 'Créez votre première note en appuyant sur +'}
          </ThemedText>
        </View>
      )}
      
      {/* Bouton flottant pour ajouter une note */}
      <Animated.View style={[styles.fab, { transform: [{ scale: fabAnim }] }]}>
        <TouchableOpacity
          onPress={createNote}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={['#d30d0d', '#b00a0a']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.fabGradient}
          >
            <Feather name="plus" size={28} color="#FFFFFF" />
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>
    </Animated.View>
  );

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <LinearGradient
        colors={['#F5F7FA', '#FFFFFF']}
        style={styles.gradient}
      >
        {selectedNote ? renderNoteDetail() : renderNoteList()}
      </LinearGradient>
    </View>
  );
}

// ✅ STYLES - Inchangés mais avec quelques améliorations
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  noteList: {
    flex: 1,
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: 'transparent',
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#141622',
  },
  headerActions: {
    flexDirection: 'row',
    gap: 12,
  },
  headerButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  headerButtonActive: {
    backgroundColor: '#FFF0F0',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 52,
    borderWidth: 1,
    borderColor: '#E8E9ED',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 1,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    color: '#141622',
    fontSize: 16,
    height: '100%',
  },
  clearButton: {
    padding: 8,
  },
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statsText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  notesGrid: {
    paddingHorizontal: 16,
    paddingBottom: 100,
  },
  gridColumnWrapper: {
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  gridNoteCard: {
    width: '48%',
    padding: 16,
    borderRadius: 20,
    backgroundColor: '#FFEAD2',
    minHeight: 160,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  gridNoteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  gridNoteTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#141622',
    flex: 1,
  },
  favoriteIcon: {
    opacity: 0.5,
  },
  favoriteIconActive: {
    opacity: 1,
  },
  gridNoteContent: {
    fontSize: 13,
    color: '#444',
    lineHeight: 18,
    flex: 1,
  },
  gridNoteFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  gridNoteDate: {
    fontSize: 11,
    color: '#666',
  },
  gridNoteActions: {
    flexDirection: 'row',
    gap: 12,
  },
  notesList: {
    paddingBottom: 100,
  },
  listNoteCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    marginBottom: 12,
    marginHorizontal: 20,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  listNoteColor: {
    width: 4,
    height: '100%',
    borderRadius: 2,
    marginRight: 16,
  },
  listNoteContent: {
    flex: 1,
  },
  listNoteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  listNoteTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#141622',
    flex: 1,
  },
  listNotePreview: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 8,
  },
  listNoteFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  listNoteDate: {
    fontSize: 12,
    color: '#999',
  },
  listNoteActions: {
    flexDirection: 'row',
    gap: 16,
  },
  listNoteAction: {
    padding: 4,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    marginTop: -50,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#141622',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 15,
    color: '#999',
    textAlign: 'center',
    lineHeight: 22,
  },
  fab: {
    position: 'absolute',
    bottom: 30,
    right: 20,
  },
  fabGradient: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#d30d0d',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  noteDetail: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  noteDetailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  noteDetailBack: {
    padding: 8,
  },
  noteDetailActions: {
    flexDirection: 'row',
    gap: 16,
  },
  noteDetailAction: {
    padding: 8,
  },
  noteEdit: {
    flex: 1,
    padding: 20,
  },
  noteTitleInput: {
    fontSize: 24,
    fontWeight: '600',
    color: '#141622',
    paddingVertical: 12,
    paddingHorizontal: 0,
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  noteContentInput: {
    flex: 1,
    fontSize: 16,
    color: '#141622',
    lineHeight: 24,
    paddingVertical: 12,
    paddingHorizontal: 0,
    textAlignVertical: 'top',
  },
  noteEditFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    paddingVertical: 20,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  cancelButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    backgroundColor: '#F5F5F5',
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 15,
    fontWeight: '600',
  },
  saveButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  saveGradient: {
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  noteView: {
    flex: 1,
    padding: 20,
  },
  noteViewTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#141622',
    marginBottom: 8,
  },
  noteViewDate: {
    fontSize: 14,
    color: '#999',
    marginBottom: 24,
  },
  noteViewContent: {
    flex: 1,
  },
  noteViewText: {
    fontSize: 16,
    color: '#141622',
    lineHeight: 26,
  },
});