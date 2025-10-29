import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const englishData = require('./data/english.json');
const spanishData = require('./data/spanish.json');

const App = () => {
  const [currentScreen, setCurrentScreen] = useState('loading');
  const [currentUser, setCurrentUser] = useState(null);
  
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  
  const [selectedLanguage, setSelectedLanguage] = useState(null);
  const [selectedMethod, setSelectedMethod] = useState(null);
  const [selectedLesson, setSelectedLesson] = useState(null);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [testAnswers, setTestAnswers] = useState([]);
  const [testResults, setTestResults] = useState(null);

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const userJson = await AsyncStorage.getItem('currentUser');
      if (userJson) {
        const user = JSON.parse(userJson);
        setCurrentUser(user);
        setCurrentScreen('home');
      } else {
        setCurrentScreen('login');
      }
    } catch (error) {
      console.error('Error checking auth:', error);
      setCurrentScreen('login');
    }
  };

  const handleRegister = async () => {
    if (!email || !username || !password) {
      Alert.alert('Błąd', 'Wypełnij wszystkie pola');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Błąd', 'Hasło musi mieć minimum 6 znaków');
      return;
    }

    try {
      const usersJson = await AsyncStorage.getItem('users');
      const users = usersJson ? JSON.parse(usersJson) : [];

      if (users.find(u => u.email === email)) {
        Alert.alert('Błąd', 'Ten email jest już zarejestrowany');
        return;
      }

      const newUser = {
        email,
        username,
        password,
        completedLessons: [],
      };

      users.push(newUser);
      await AsyncStorage.setItem('users', JSON.stringify(users));
      await AsyncStorage.setItem('currentUser', JSON.stringify(newUser));

      setCurrentUser(newUser);
      setCurrentScreen('home');
      Alert.alert('Sukces', `Witaj ${username}!`);
    } catch (error) {
      Alert.alert('Błąd', 'Nie udało się utworzyć konta');
    }
  };

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Błąd', 'Wypełnij wszystkie pola');
      return;
    }

    try {
      const usersJson = await AsyncStorage.getItem('users');
      const users = usersJson ? JSON.parse(usersJson) : [];

      const user = users.find(u => u.email === email && u.password === password);

      if (user) {
        await AsyncStorage.setItem('currentUser', JSON.stringify(user));
        setCurrentUser(user);
        setCurrentScreen('home');
      } else {
        Alert.alert('Błąd', 'Nieprawidłowy email lub hasło');
      }
    } catch (error) {
      Alert.alert('Błąd', 'Nie udało się zalogować');
    }
  };

  const handleLogout = async () => {
    try {
      await AsyncStorage.removeItem('currentUser');
      setCurrentUser(null);
      setSelectedLanguage(null);
      setSelectedMethod(null);
      setSelectedLesson(null);
      setCurrentScreen('login');
      setEmail('');
      setPassword('');
      setUsername('');
    } catch (error) {
      Alert.alert('Błąd', 'Nie udało się wylogować');
    }
  };

  const markLessonCompleted = async (lessonId) => {
    if (!currentUser) return;

    try {
      const updatedUser = {
        ...currentUser,
        completedLessons: [...new Set([...currentUser.completedLessons, lessonId])],
      };

      setCurrentUser(updatedUser);
      await AsyncStorage.setItem('currentUser', JSON.stringify(updatedUser));

      const usersJson = await AsyncStorage.getItem('users');
      const users = usersJson ? JSON.parse(usersJson) : [];
      const userIndex = users.findIndex(u => u.email === currentUser.email);
      if (userIndex !== -1) {
        users[userIndex] = updatedUser;
        await AsyncStorage.setItem('users', JSON.stringify(users));
      }
    } catch (error) {
      console.error('Error marking lesson completed:', error);
    }
  };

  const getCurrentData = () => {
    return selectedLanguage === 'english' ? englishData : spanishData;
  };

  const selectLanguage = (lang) => {
    setSelectedLanguage(lang);
    setCurrentScreen('method');
  };

  const selectMethod = (method) => {
    setSelectedMethod(method);
    setCurrentScreen('lesson');
  };

  const selectLesson = (lesson) => {
    setSelectedLesson(lesson);
    setCurrentCardIndex(0);
    setShowAnswer(false);
    setCurrentScreen('flashcards');
  };

  const nextCard = () => {
    if (selectedLesson && currentCardIndex < selectedLesson.flashcards.length - 1) {
      setCurrentCardIndex(currentCardIndex + 1);
      setShowAnswer(false);
    } else {
      setTestAnswers(new Array(selectedLesson?.flashcards.length).fill(''));
      setCurrentScreen('test');
    }
  };

  const submitTest = async () => {
    if (!selectedLesson) return;
    
    let correct = 0;
    selectedLesson.flashcards.forEach((card, index) => {
      if (testAnswers[index]?.toLowerCase().trim() === card.foreign.toLowerCase()) {
        correct++;
      }
    });

    setTestResults({correct, total: selectedLesson.flashcards.length});
    
    if (correct >= 5) {
      await markLessonCompleted(selectedLesson.id);
    }
    
    setCurrentScreen('results');
  };

  const handleResultAction = (action) => {
    if (action === 'repeat') {
      selectLesson(selectedLesson);
    } else if (action === 'harder') {
      const data = getCurrentData();
      const nextLesson = data.lessons.find(l => l.id === selectedLesson?.nextLessonId);
      if (nextLesson) {
        selectLesson(nextLesson);
      } else {
        setCurrentScreen('lesson');
      }
    } else {
      setCurrentScreen('home');
      setSelectedLanguage(null);
      setSelectedMethod(null);
      setSelectedLesson(null);
    }
  };

  if (currentScreen === 'loading') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4CAF50" />
          <Text style={styles.loadingText}>Ładowanie...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (currentScreen === 'login') {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.authContainer}>
          <Text style={styles.authTitle}>🎓 Fiszki Językowe</Text>
          <Text style={styles.authSubtitle}>Zaloguj się do swojego konta</Text>

          <TextInput
            style={styles.input}
            placeholder="Email"
            placeholderTextColor="#666"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />

          <TextInput
            style={styles.input}
            placeholder="Hasło"
            placeholderTextColor="#666"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <TouchableOpacity style={styles.primaryButton} onPress={handleLogin}>
            <Text style={styles.buttonText}>Zaloguj się</Text>
          </TouchableOpacity>

          <View style={styles.switchAuthContainer}>
            <Text style={styles.switchAuthText}>Nie masz konta? </Text>
            <TouchableOpacity onPress={() => setCurrentScreen('register')}>
              <Text style={styles.switchAuthLink}>Zarejestruj się</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (currentScreen === 'register') {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.authContainer}>
          <Text style={styles.authTitle}>📝 Rejestracja</Text>
          <Text style={styles.authSubtitle}>Utwórz nowe konto</Text>

          <TextInput
            style={styles.input}
            placeholder="Nazwa użytkownika"
            placeholderTextColor="#666"
            value={username}
            onChangeText={setUsername}
          />

          <TextInput
            style={styles.input}
            placeholder="Email"
            placeholderTextColor="#666"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />

          <TextInput
            style={styles.input}
            placeholder="Hasło (min. 6 znaków)"
            placeholderTextColor="#666"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <TouchableOpacity style={styles.primaryButton} onPress={handleRegister}>
            <Text style={styles.buttonText}>Zarejestruj się</Text>
          </TouchableOpacity>

          <View style={styles.switchAuthContainer}>
            <Text style={styles.switchAuthText}>Masz już konto? </Text>
            <TouchableOpacity onPress={() => setCurrentScreen('login')}>
              <Text style={styles.switchAuthLink}>Zaloguj się</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (currentScreen === 'home') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.screenContainer}>
          <View style={styles.headerContainer}>
            <Text style={styles.welcomeText}>Witaj, {currentUser?.username}! 👋</Text>
            <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
              <Text style={styles.logoutText}>Wyloguj</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.mainTitle}>Menu kursu</Text>
          <Text style={styles.subtitle}>Wybierz język, którego chcesz się uczyć</Text>

          <TouchableOpacity
            style={[styles.languageCard, styles.englishCard]}
            onPress={() => selectLanguage('english')}>
            <Text style={styles.languageIcon}>🇬🇧</Text>
            <Text style={styles.languageCardTitle}>Język Angielski</Text>
            <Text style={styles.languageCardSubtitle}>English</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.languageCard, styles.spanishCard]}
            onPress={() => selectLanguage('spanish')}>
            <Text style={styles.languageIcon}>🇪🇸</Text>
            <Text style={styles.languageCardTitle}>Język Hiszpański</Text>
            <Text style={styles.languageCardSubtitle}>Español</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (currentScreen === 'method' && selectedLanguage) {
    const data = getCurrentData();
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.screenContainer}>
          <Text style={styles.mainTitle}>{data.language}</Text>
          <Text style={styles.subtitle}>Wybierz sposób nauki</Text>

          <TouchableOpacity
            style={[styles.methodCard, styles.translationCard]}
            onPress={() => selectMethod('translation')}>
            <Text style={styles.methodIcon}>📖</Text>
            <Text style={styles.methodTitle}>Tłumaczenie</Text>
            <Text style={styles.methodDescription}>
              Naucz się tłumaczyć pojedyncze słowa
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.methodCard, styles.phrasesCard]}
            onPress={() => selectMethod('phrases')}>
            <Text style={styles.methodIcon}>💬</Text>
            <Text style={styles.methodTitle}>Proste zwroty</Text>
            <Text style={styles.methodDescription}>
              Poznaj podstawowe wyrażenia i zwroty
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.backButton}
            onPress={() => setCurrentScreen('home')}>
            <Text style={styles.backButtonText}>← Powrót do menu głównego</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (currentScreen === 'lesson' && selectedMethod) {
    const data = getCurrentData();
    const lessons = data.lessons.filter(l => l.type === selectedMethod);
    const newLessons = lessons.filter(l => l.category === 'new');
    const reviewLessons = lessons.filter(l => l.category === 'review');

    return (
      <SafeAreaView style={styles.container}>
        <ScrollView style={styles.screenContainer}>
          <Text style={styles.mainTitle}>
            {selectedMethod === 'translation' ? '📖 Tłumaczenie' : '💬 Proste zwroty'}
          </Text>
          <Text style={styles.subtitle}>Wybierz lekcję</Text>

          {newLessons.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>Nowa lekcja</Text>
              {newLessons.map((lesson) => (
                <TouchableOpacity
                  key={lesson.id}
                  style={styles.lessonCard}
                  onPress={() => selectLesson(lesson)}>
                  <Text style={styles.lessonTitle}>{lesson.name}</Text>
                  <Text style={styles.lessonInfo}>
                    {lesson.flashcards.length} fiszek
                    {currentUser?.completedLessons.includes(lesson.id) && ' ✅'}
                  </Text>
                </TouchableOpacity>
              ))}
            </>
          )}

          {reviewLessons.length > 0 && (
            <>
              <Text style={[styles.sectionTitle, {marginTop: 20}]}>Powtórka z poprzednich</Text>
              {reviewLessons.map((lesson) => (
                <TouchableOpacity
                  key={lesson.id}
                  style={[styles.lessonCard, styles.reviewCard]}
                  onPress={() => selectLesson(lesson)}>
                  <Text style={styles.lessonTitle}>{lesson.name}</Text>
                  <Text style={styles.lessonInfo}>
                    {lesson.flashcards.length} fiszek
                    {currentUser?.completedLessons.includes(lesson.id) && ' ✅'}
                  </Text>
                </TouchableOpacity>
              ))}
            </>
          )}

          <TouchableOpacity
            style={styles.backButton}
            onPress={() => setCurrentScreen('method')}>
            <Text style={styles.backButtonText}>← Powrót do wyboru sposobu nauki</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (currentScreen === 'flashcards' && selectedLesson) {
    const currentCard = selectedLesson.flashcards[currentCardIndex];
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.screenContainer}>
          <View style={styles.progressContainer}>
            <Text style={styles.progressText}>
              Fiszka {currentCardIndex + 1} / {selectedLesson.flashcards.length}
            </Text>
            <Text style={styles.lessonTypeText}>{selectedLesson.name}</Text>
          </View>

          <View style={styles.flashcard}>
            <Text style={styles.flashcardLabel}>Polski:</Text>
            <Text style={styles.flashcardPolish}>{currentCard.polish}</Text>

            {showAnswer && (
              <>
                <View style={styles.divider} />
                <Text style={styles.flashcardLabel}>
                  {selectedLanguage === 'english' ? 'Angielski:' : 'Hiszpański:'}
                </Text>
                <Text style={styles.flashcardForeign}>{currentCard.foreign}</Text>
                <Text style={styles.flashcardExample}>{currentCard.example}</Text>
              </>
            )}
          </View>

          {!showAnswer ? (
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => setShowAnswer(true)}>
              <Text style={styles.buttonText}>Pokaż odpowiedź</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.nextButton} onPress={nextCard}>
              <Text style={styles.buttonText}>
                {currentCardIndex < selectedLesson.flashcards.length - 1
                  ? 'Następna fiszka →'
                  : 'Przejdź do testu'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </SafeAreaView>
    );
  }

  if (currentScreen === 'test' && selectedLesson) {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView style={styles.screenContainer}>
          <Text style={styles.mainTitle}>Test</Text>
          <Text style={styles.subtitle}>
            Przetłumacz poniższe {selectedMethod === 'translation' ? 'słowa' : 'zwroty'}
          </Text>

          {selectedLesson.flashcards.map((card, index) => (
            <View key={card.id} style={styles.testQuestion}>
              <Text style={styles.testQuestionNumber}>{index + 1}.</Text>
              <Text style={styles.testQuestionText}>{card.polish}</Text>
              <TextInput
                style={styles.testInput}
                placeholder="Wpisz tłumaczenie..."
                placeholderTextColor="#666"
                value={testAnswers[index]}
                onChangeText={(text) => {
                  const newAnswers = [...testAnswers];
                  newAnswers[index] = text;
                  setTestAnswers(newAnswers);
                }}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
          ))}

          <TouchableOpacity style={styles.primaryButton} onPress={submitTest}>
            <Text style={styles.buttonText}>Sprawdź odpowiedzi</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (currentScreen === 'results' && testResults && selectedLesson) {
    const passed = testResults.correct >= 5;
    const hasHarderLesson = selectedLesson.nextLessonId !== null;

    return (
      <SafeAreaView style={styles.container}>
        <ScrollView style={styles.screenContainer}>
          <Text style={styles.mainTitle}>Wynik testu</Text>

          <View style={[styles.resultCard, passed ? styles.passedCard : styles.failedCard]}>
            <Text style={styles.resultScore}>
              {testResults.correct} / {testResults.total}
            </Text>
            <Text style={styles.resultStatus}>
              {passed ? '✅ 5 i więcej' : '❌ Mniej niż 5'}
            </Text>
            <Text style={styles.resultMessage}>
              {passed
                ? 'Gratulacje! Zaliczono!'
                : 'Spróbuj ponownie, żeby zdać test'}
            </Text>
          </View>

          <Text style={styles.answersTitle}>Twoje odpowiedzi:</Text>
          {selectedLesson.flashcards.map((card, index) => {
            const isCorrect =
              testAnswers[index]?.toLowerCase().trim() === card.foreign.toLowerCase();
            return (
              <View key={card.id} style={styles.answerRow}>
                <Text style={styles.answerQuestion}>{card.polish}</Text>
                <Text style={isCorrect ? styles.correctAnswer : styles.wrongAnswer}>
                  {testAnswers[index] || '(brak odpowiedzi)'}
                </Text>
                {!isCorrect && (
                  <Text style={styles.correctAnswerLabel}>
                    Poprawnie: {card.foreign}
                  </Text>
                )}
              </View>
            );
          })}

          {passed && hasHarderLesson && (
            <>
              <Text style={styles.decisionTitle}>Co chcesz zrobić dalej?</Text>
              <TouchableOpacity
                style={styles.harderButton}
                onPress={() => handleResultAction('harder')}>
                <Text style={styles.buttonText}>
                  ⬆️ Przejście do lekcji o poziom trudniejszej
                </Text>
              </TouchableOpacity>
            </>
          )}

          {!passed && (
            <>
              <Text style={styles.decisionTitle}>Spróbuj ponownie</Text>
              <TouchableOpacity
                style={styles.repeatButton}
                onPress={() => handleResultAction('repeat')}>
                <Text style={styles.buttonText}>🔄 Powrót do krótkiego kursu</Text>
              </TouchableOpacity>
            </>
          )}

          <TouchableOpacity
            style={styles.menuButton}
            onPress={() => handleResultAction('menu')}>
            <Text style={styles.buttonText}>🏠 Powrót do menu</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return null;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#ffffff',
    fontSize: 18,
    marginTop: 20,
  },
  authContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 30,
  },
  authTitle: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 10,
  },
  authSubtitle: {
    fontSize: 16,
    color: '#aaa',
    textAlign: 'center',
    marginBottom: 40,
  },
  input: {
    backgroundColor: '#2a2a2a',
    color: '#ffffff',
    padding: 15,
    borderRadius: 12,
    fontSize: 16,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#444',
  },
  primaryButton: {
    backgroundColor: '#4CAF50',
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  switchAuthContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 25,
  },
  switchAuthText: {
    color: '#aaa',
    fontSize: 15,
  },
  switchAuthLink: {
    color: '#4CAF50',
    fontSize: 15,
    fontWeight: 'bold',
  },
  screenContainer: {
    flex: 1,
    padding: 20,
  },
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 30,
    marginTop: 10,
  },
  welcomeText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
    flex: 1,
  },
  logoutButton: {
    backgroundColor: '#f44336',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 8,
  },
  logoutText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  mainTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#aaa',
    textAlign: 'center',
    marginBottom: 30,
  },
  languageCard: {
    padding: 30,
    borderRadius: 20,
    marginBottom: 20,
    alignItems: 'center',
    elevation: 5,
  },
  englishCard: {
    backgroundColor: '#2196F3',
  },
  spanishCard: {
    backgroundColor: '#FF9800',
  },
  languageIcon: {
    fontSize: 60,
    marginBottom: 10,
  },
  languageCardTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 5,
  },
  languageCardSubtitle: {
    fontSize: 16,
    color: '#ffffff',
    opacity: 0.9,
  },
  methodCard: {
    padding: 25,
    borderRadius: 20,
    marginBottom: 20,
    alignItems: 'center',
    elevation: 3,
  },
  translationCard: {
    backgroundColor: '#673AB7',
  },
  phrasesCard: {
    backgroundColor: '#009688',
  },
  methodIcon: {
    fontSize: 50,
    marginBottom: 15,
  },
  methodTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 8,
  },
  methodDescription: {
    fontSize: 14,
    color: '#ffffff',
    opacity: 0.9,
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#4CAF50',
    marginBottom: 15,
  },
  lessonCard: {
    backgroundColor: '#2a2a2a',
    padding: 20,
    borderRadius: 15,
    marginBottom: 15,
    borderLeftWidth: 4,
    borderLeftColor: '#4CAF50',
  },
  reviewCard: {
    borderLeftColor: '#FF9800',
  },
  lessonTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 5,
  },
  lessonInfo: {
    fontSize: 14,
    color: '#aaa',
  },
  lessonTypeText: {
    fontSize: 14,
    color: '#4CAF50',
    marginTop: 5,
  },
  progressContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  progressText: {
    fontSize: 16,
    color: '#aaa',
  },
  flashcard: {
    backgroundColor: '#2a2a2a',
    padding: 30,
    borderRadius: 20,
    marginBottom: 30,
    minHeight: 300,
    justifyContent: 'center',
    elevation: 10,
  },
  flashcardLabel: {
    fontSize: 14,
    color: '#aaa',
    marginBottom: 5,
  },
  flashcardPolish: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 20,
  },
  divider: {
    height: 2,
    backgroundColor: '#444',
    marginVertical: 20,
  },
  flashcardForeign: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#4CAF50',
    marginBottom: 15,
  },
  flashcardExample: {
    fontSize: 16,
    color: '#aaa',
    fontStyle: 'italic',
  },
  nextButton: {
    backgroundColor: '#2196F3',
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
  },
  testQuestion: {
    backgroundColor: '#2a2a2a',
    padding: 20,
    borderRadius: 12,
    marginBottom: 15,
  },
  testQuestionNumber: {
    fontSize: 16,
    color: '#4CAF50',
    fontWeight: 'bold',
    marginBottom: 5,
  },
  testQuestionText: {
    fontSize: 18,
    color: '#ffffff',
    marginBottom: 10,
  },
  testInput: {
    backgroundColor: '#1a1a1a',
    color: '#ffffff',
    padding: 12,
    borderRadius: 8,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#444',
  },
  resultCard: {
    padding: 40,
    borderRadius: 20,
    alignItems: 'center',
    marginBottom: 30,
  },
  passedCard: {
    backgroundColor: '#2e7d32',
  },
  failedCard: {
    backgroundColor: '#c62828',
  },
  resultScore: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  resultStatus: {
    fontSize: 20,
    color: '#ffffff',
    marginTop: 10,
    fontWeight: 'bold',
  },
  resultMessage: {
    fontSize: 16,
    color: '#ffffff',
    marginTop: 10,
    textAlign: 'center',
  },
  answersTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 15,
  },
  answerRow: {
    backgroundColor: '#2a2a2a',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
  },
  answerQuestion: {
    fontSize: 16,
    color: '#aaa',
    marginBottom: 5,
  },
  correctAnswer: {
    fontSize: 18,
    color: '#4CAF50',
    fontWeight: 'bold',
  },
  wrongAnswer: {
    fontSize: 18,
    color: '#f44336',
    fontWeight: 'bold',
  },
  correctAnswerLabel: {
    fontSize: 14,
    color: '#4CAF50',
    marginTop: 5,
  },
  decisionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
    marginTop: 20,
    marginBottom: 15,
    textAlign: 'center',
  },
  harderButton: {
    backgroundColor: '#4CAF50',
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 15,
  },
  repeatButton: {
    backgroundColor: '#FF9800',
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 15,
  },
  menuButton: {
    backgroundColor: '#2196F3',
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 15,
  },
  backButton: {
    backgroundColor: '#555',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 40,
  },
  backButtonText: {
    fontSize: 16,
    color: '#ffffff',
  },
});



export default App;
