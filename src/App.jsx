import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Trash2, ClipboardList, CheckCircle2, Circle, Clock, LogOut } from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { 
    getAuth, 
    onAuthStateChanged, 
    GoogleAuthProvider,
    signInWithPopup,
    signOut
} from 'firebase/auth';
import { 
    getFirestore, 
    collection, 
    query, 
    where, 
    onSnapshot, 
    addDoc, 
    doc, 
    updateDoc, 
    deleteDoc,
    setLogLevel
} from 'firebase/firestore';

// --- Provided Firebase Configuration ---
const firebaseConfig = {
  apiKey: "AIzaSyBpOOvcZoudZBUqGCZxegKIaHtigjBt6y0",
  authDomain: "daily-planner-ecafe.firebaseapp.com",
  projectId: "daily-planner-ecafe",
  storageBucket: "daily-planner-ecafe.firebasestorage.app",
  messagingSenderId: "673221266134",
  appId: "1:673221266134:web:9607175e573156f573d777",
  measurementId: "G-BLZZ80GPLL"
};

// --- Firebase Initialization ---
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
setLogLevel('debug');

// --- Simple Google Icon Component ---
const GoogleIcon = () => (
    <svg className="w-5 h-5" viewBox="0 0 48 48">
        <path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"></path>
        <path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"></path>
        <path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z"></path>
        <path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.574l6.19,5.238C39.904,36.469,44,30.836,44,24C44,22.659,43.862,21.35,43.611,20.083z"></path>
    </svg>
);


// --- Login Component ---
const LoginView = () => {
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleGoogleSignIn = async () => {
        setLoading(true);
        setError('');
        const provider = new GoogleAuthProvider();
        try {
            await signInWithPopup(auth, provider);
            // onAuthStateChanged will handle the navigation to the planner view
        } catch (err) {
            setError('Failed to sign in with Google. Please try again.');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-gray-900 text-white p-4">
            <div className="w-full max-w-md bg-gray-800 p-8 rounded-xl shadow-lg text-center">
                <ClipboardList size={48} className="mx-auto text-cyan-400" />
                <h1 className="text-3xl font-bold mt-4">Daily Planner</h1>
                <p className="text-gray-400 mt-2 mb-8">Sign in to continue</p>
                
                <button 
                    onClick={handleGoogleSignIn} 
                    disabled={loading} 
                    className="w-full flex items-center justify-center gap-3 bg-white text-gray-800 font-bold py-3 px-4 rounded-lg transition-transform transform hover:scale-105 shadow-md disabled:bg-gray-300 disabled:cursor-not-allowed"
                >
                    <GoogleIcon />
                    {loading ? 'Signing in...' : 'Sign in with Google'}
                </button>
                
                {error && <p className="mt-4 text-center text-red-400">{error}</p>}
            </div>
        </div>
    );
};


// --- Planner Component ---
const PlannerView = ({ user }) => {
    const [tasks, setTasks] = useState([]);
    const [newTaskTitle, setNewTaskTitle] = useState('');
    const [newTaskTime, setNewTaskTime] = useState('');

    const getTodaysDate = () => new Date().toLocaleDateString('en-CA');

    useEffect(() => {
        if (!user) return;
        const appId = "daily-planner-ecafe";
        const tasksCollectionPath = `/artifacts/${appId}/users/${user.uid}/daily_tasks`;
        const q = query(collection(db, tasksCollectionPath), where("date", "==", getTodaysDate()));

        const unsubscribe = onSnapshot(q, (querySnapshot) => {
            const tasksData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setTasks(tasksData);
        }, (error) => console.error("Error fetching tasks:", error));

        return () => unsubscribe();
    }, [user]);

    const sortedTasks = useMemo(() => [...tasks].sort((a, b) => (a.time || '23:59').localeCompare(b.time || '23:59')), [tasks]);
    const progress = useMemo(() => tasks.length > 0 ? (tasks.filter(t => t.completed).length / tasks.length) * 100 : 0, [tasks]);

    const handleAddTask = async (e) => {
        e.preventDefault();
        if (!newTaskTitle.trim()) return;
        const appId = "daily-planner-ecafe";
        const tasksCollectionPath = `/artifacts/${appId}/users/${user.uid}/daily_tasks`;
        await addDoc(collection(db, tasksCollectionPath), {
            title: newTaskTitle,
            time: newTaskTime,
            completed: false,
            date: getTodaysDate(),
        });
        setNewTaskTitle('');
        setNewTaskTime('');
    };

    const toggleTask = async (task) => {
        const appId = "daily-planner-ecafe";
        const docRef = doc(db, `/artifacts/${appId}/users/${user.uid}/daily_tasks`, task.id);
        await updateDoc(docRef, { completed: !task.completed });
    };

    const deleteTask = async (taskId) => {
        const appId = "daily-planner-ecafe";
        const docRef = doc(db, `/artifacts/${appId}/users/${user.uid}/daily_tasks`, taskId);
        await deleteDoc(docRef);
    };

    const handleSignOut = () => signOut(auth);

    const todaysDateFormatted = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

    return (
        <div className="bg-gray-900 text-gray-100 min-h-screen font-sans p-4 sm:p-6 lg:p-8">
            <div className="max-w-3xl mx-auto">
                <header className="mb-8">
                    <div className="flex justify-between items-center">
                        <div>
                             <h1 className="text-4xl sm:text-5xl font-bold text-cyan-400 flex items-center gap-3">
                                <ClipboardList size={40} /> Daily Planner
                            </h1>
                            <p className="text-lg text-gray-400">{todaysDateFormatted}</p>
                        </div>
                        <button onClick={handleSignOut} className="flex items-center gap-2 bg-gray-700 hover:bg-red-600/50 text-white font-bold py-2 px-4 rounded-lg transition">
                            <LogOut size={20} />
                            <span>Sign Out</span>
                        </button>
                    </div>
                </header>

                <div className="bg-gray-800 p-6 rounded-xl shadow-lg mb-8">
                    <h2 className="text-2xl font-semibold mb-4 text-white">Add New Task</h2>
                    <form onSubmit={handleAddTask} className="space-y-4">
                        <input type="text" value={newTaskTitle} onChange={(e) => setNewTaskTitle(e.target.value)} placeholder="Task Title" className="w-full bg-gray-700 text-white p-3 rounded-lg border-2 border-gray-600 focus:outline-none focus:ring-2 focus:ring-cyan-500"/>
                        <input type="time" value={newTaskTime} onChange={(e) => setNewTaskTime(e.target.value)} className="w-full bg-gray-700 text-white p-3 rounded-lg border-2 border-gray-600 focus:outline-none focus:ring-2 focus:ring-cyan-500"/>
                        <button type="submit" className="w-full flex items-center justify-center gap-2 bg-cyan-600 hover:bg-cyan-700 text-white font-bold py-3 px-4 rounded-lg transition-transform transform hover:scale-105 shadow-md">
                            <Plus size={20} /> Add Task
                        </button>
                    </form>
                </div>

                <div className="mb-8">
                    <div className="flex justify-between items-center mb-2">
                        <h3 className="font-semibold text-xl">Daily Progress</h3>
                        <span className="text-cyan-400 font-bold">{Math.round(progress)}%</span>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-4">
                        <div className="bg-gradient-to-r from-cyan-500 to-blue-500 h-4 rounded-full transition-all duration-500" style={{ width: `${progress}%` }}></div>
                    </div>
                </div>

                <div className="space-y-4">
                    {sortedTasks.map((task) => (
                        <div key={task.id} className={`bg-gray-800 p-5 rounded-lg shadow-md flex items-center gap-4 ${task.completed ? 'opacity-50' : ''}`}>
                            <button onClick={() => toggleTask(task)}>{task.completed ? <CheckCircle2 size={24} className="text-green-400" /> : <Circle size={24} className="text-gray-500" />}</button>
                            <p className={`flex-grow font-bold text-lg ${task.completed ? 'line-through text-gray-500' : 'text-white'}`}>{task.title}</p>
                            {task.time && <div className="flex items-center gap-2 text-cyan-400 bg-gray-700/50 px-3 py-1 rounded-full"><Clock size={16} /><span className="font-mono text-sm">{task.time}</span></div>}
                            <button onClick={() => deleteTask(task.id)} className="text-gray-500 hover:text-red-500"><Trash2 size={20} /></button>
                        </div>
                    ))}
                </div>
                
                {tasks.length === 0 && <div className="text-center py-12"><p className="text-gray-500 text-lg">Your day is clear. Add a task to get started!</p></div>}
            </div>
        </div>
    );
};


// --- Main App Component ---
export default function App() {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            setUser(currentUser);
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    if (loading) {
        return (
            <div className="bg-gray-900 min-h-screen flex justify-center items-center">
                <div className="animate-pulse flex flex-col items-center gap-4">
                    <ClipboardList size={48} className="text-cyan-500" />
                    <p className="text-white text-lg">Loading Planner...</p>
                </div>
            </div>
        );
    }

    return user ? <PlannerView user={user} /> : <LoginView />;
}