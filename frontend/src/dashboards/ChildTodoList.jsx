import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../api/axios';

const ChildTodoList = () => {
    const navigate = useNavigate();
    const [tasks, setTasks] = useState([]);
    const [inputValue, setInputValue] = useState('');
    const [isAdding, setIsAdding] = useState(false);
    const [loading, setLoading] = useState(true);
    const inputRef = useRef(null);

    // Override parent main content background
    useEffect(() => {
        const main = document.querySelector('.parent-main-content');
        if (main) {
            main.style.background = '#0a1128';
            main.style.padding = '0';
        }
        return () => {
            if (main) {
                main.style.background = '';
                main.style.padding = '';
            }
        };
    }, []);

    // Fetch tasks from backend on mount
    useEffect(() => {
        API.get('/parents/tasks/')
            .then(res => setTasks(res.data))
            .catch(err => console.error('Failed to load tasks:', err))
            .finally(() => setLoading(false));
    }, []);

    useEffect(() => {
        if (isAdding && inputRef.current) {
            inputRef.current.focus();
        }
    }, [isAdding]);

    const handleAddClick = () => {
        setIsAdding(true);
        setInputValue('');
    };

    const handleKeyDown = async (e) => {
        if (e.key === 'Enter' && inputValue.trim()) {
            try {
                const res = await API.post('/parents/tasks/', { text: inputValue.trim() });
                setTasks(prev => [...prev, res.data]);
            } catch (err) {
                console.error('Failed to save task:', err);
            }
            setInputValue('');
            setIsAdding(false);
        }
        if (e.key === 'Escape') {
            setIsAdding(false);
            setInputValue('');
        }
    };

    const handleRemove = async (id) => {
        try {
            await API.delete(`/parents/tasks/${id}/`);
            setTasks(prev => prev.filter(t => t.id !== id));
        } catch (err) {
            console.error('Failed to delete task:', err);
        }
    };

    return (
        <div style={{ margin: '-1.5rem', minHeight: '100%', background: '#0a1128', padding: '2rem 3rem 4rem 3rem' }}>
            <div className="w-full">
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2.5rem' }}>
                    <button
                        onClick={() => navigate('/parent')}
                        style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#60a5fa', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em' }}
                    >
                        <span style={{ fontSize: '1.3rem' }}>←</span> Dashboard
                    </button>
                    <div style={{ textAlign: 'right' }}>
                        <h1 style={{ fontSize: '2.5rem', fontFamily: 'Outfit, sans-serif', fontWeight: 900, color: 'white', margin: 0 }}>
                            Child's <span style={{ background: 'linear-gradient(to right, #60a5fa, #818cf8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>To-Do List</span>
                        </h1>
                        <p style={{ color: '#64748b', fontSize: '0.85rem', marginTop: '4px' }}>Tasks are saved and persist across sessions</p>
                    </div>
                </div>

                {/* Loading */}
                {loading && (
                    <p style={{ color: '#475569', textAlign: 'center', marginTop: '2rem' }}>Loading tasks...</p>
                )}

                {/* Task List */}
                {!loading && (
                    <div style={{ display: 'grid', gap: '12px' }}>
                        {tasks.map((task, index) => (
                            <div key={task.id} style={{
                                background: 'rgba(30, 41, 59, 0.6)',
                                border: '1px solid rgba(71, 85, 105, 0.4)',
                                borderRadius: '16px',
                                padding: '1.2rem 1.6rem',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '16px',
                                backdropFilter: 'blur(12px)',
                                animation: 'fadeIn 0.4s ease'
                            }}>
                                <div style={{
                                    width: '36px', height: '36px', borderRadius: '50%',
                                    background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    color: 'white', fontWeight: 800, fontSize: '0.85rem', flexShrink: 0
                                }}>
                                    {index + 1}
                                </div>
                                <span style={{ flex: 1, color: '#e2e8f0', fontSize: '1.05rem', fontFamily: 'Inter, sans-serif' }}>{task.text}</span>
                                <button
                                    onClick={() => handleRemove(task.id)}
                                    style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '8px', color: '#f87171', cursor: 'pointer', padding: '4px 10px', fontSize: '0.75rem' }}
                                >✕</button>
                            </div>
                        ))}

                        {/* Active Input Row */}
                        {isAdding && (
                            <div style={{
                                background: 'rgba(59, 130, 246, 0.08)',
                                border: '1px solid rgba(59, 130, 246, 0.4)',
                                borderRadius: '16px',
                                padding: '1.2rem 1.6rem',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '16px',
                                backdropFilter: 'blur(12px)',
                                animation: 'fadeIn 0.3s ease'
                            }}>
                                <div style={{
                                    width: '36px', height: '36px', borderRadius: '50%',
                                    background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    color: 'white', fontWeight: 800, fontSize: '0.85rem', flexShrink: 0
                                }}>
                                    {tasks.length + 1}
                                </div>
                                <input
                                    ref={inputRef}
                                    value={inputValue}
                                    onChange={e => setInputValue(e.target.value)}
                                    onKeyDown={handleKeyDown}
                                    placeholder={`Enter Task ${tasks.length + 1}...`}
                                    style={{
                                        flex: 1, background: 'transparent', border: 'none', outline: 'none',
                                        color: '#e2e8f0', fontSize: '1.05rem', fontFamily: 'Inter, sans-serif',
                                    }}
                                />
                                <span style={{ color: '#475569', fontSize: '0.75rem' }}>Press Enter ↵</span>
                            </div>
                        )}
                    </div>
                )}

                {/* Add Task Button */}
                {!isAdding && !loading && (
                    <button
                        onClick={handleAddClick}
                        style={{
                            marginTop: '1.5rem',
                            display: 'flex', alignItems: 'center', gap: '10px',
                            background: 'rgba(59, 130, 246, 0.1)',
                            border: '2px dashed rgba(59, 130, 246, 0.4)',
                            borderRadius: '16px', padding: '1rem 1.6rem',
                            color: '#60a5fa', cursor: 'pointer', width: '100%',
                            fontSize: '0.95rem', fontWeight: 600, fontFamily: 'Inter, sans-serif',
                            transition: 'all 0.2s'
                        }}
                        onMouseOver={e => e.currentTarget.style.background = 'rgba(59,130,246,0.18)'}
                        onMouseOut={e => e.currentTarget.style.background = 'rgba(59,130,246,0.1)'}
                    >
                        <span style={{
                            width: '32px', height: '32px', borderRadius: '50%',
                            background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            color: 'white', fontSize: '1.3rem', fontWeight: 300
                        }}>+</span>
                        Enter Task {tasks.length + 1}
                    </button>
                )}

                {tasks.length === 0 && !isAdding && !loading && (
                    <p style={{ textAlign: 'center', color: '#334155', marginTop: '3rem', fontFamily: 'Inter, sans-serif', fontSize: '0.9rem' }}>
                        No tasks yet. Click the button above to add the first task!
                    </p>
                )}

                <style>{`@keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }`}</style>
            </div>
        </div>
    );
};

export default ChildTodoList;
