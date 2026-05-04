import React, { useState, useRef, useEffect } from 'react';

const SearchableDropdown = ({
    options = [],
    value,
    onChange,
    placeholder = "Select an option...",
    name,
    required = false,
    disabled = false
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const dropdownRef = useRef(null);
    const inputRef = useRef(null);

    // Filter options based on search term
    const filteredOptions = options.filter(option =>
        (option || "").toString().toLowerCase().startsWith(searchTerm.toLowerCase())
    );

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
                setSearchTerm('');
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Focus input when dropdown opens
    useEffect(() => {
        if (isOpen && inputRef.current) {
            // Small delay to ensure input is rendered before focusing
            setTimeout(() => {
                inputRef.current?.focus();
            }, 50);
        }
    }, [isOpen]);

    const handleOptionClick = (option) => {
        setIsOpen(false);
        setSearchTerm('');
        onChange({ target: { name, value: option } });
    };

    const handleToggleDropdown = () => {
        if (!disabled) {
            setIsOpen(!isOpen);
            setSearchTerm(''); // Clear search when opening
        }
    };

    const handleSearchChange = (e) => {
        e.stopPropagation(); // Prevent event bubbling
        setSearchTerm(e.target.value);
    };

    return (
        <div ref={dropdownRef} style={{ position: 'relative', width: '100%' }}>
            <button
                type="button"
                onClick={handleToggleDropdown}
                disabled={disabled}
                style={{
                    width: '100%',
                    padding: '0.8rem',
                    border: '1px solid #ddd',
                    borderRadius: '8px',
                    fontSize: '1rem',
                    textAlign: 'left',
                    background: disabled ? '#f5f5f5' : 'white',
                    cursor: disabled ? 'not-allowed' : 'pointer',
                    color: value ? '#333' : '#999',
                    transition: 'border-color 0.2s',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                }}
            >
                <span>{value || placeholder}</span>
                <span style={{ fontSize: '0.8rem', color: '#667eea' }}>▼</span>
            </button>

            {isOpen && !disabled && (
                <div style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    right: 0,
                    background: 'white',
                    border: '2px solid #667eea',
                    borderRadius: '8px',
                    marginTop: '4px',
                    boxShadow: '0 8px 16px rgba(102, 126, 234, 0.15)',
                    zIndex: 10000
                }}>
                    {/* Search Input */}
                    <div style={{ padding: '8px' }}>
                        <input
                            ref={inputRef}
                            type="text"
                            value={searchTerm}
                            onChange={handleSearchChange}
                            onClick={(e) => e.stopPropagation()}
                            placeholder="Type to search..."
                            autoComplete="off"
                            autoCorrect="off"
                            autoCapitalize="off"
                            spellCheck="false"
                            autoFocus
                            style={{
                                width: '100%',
                                padding: '8px 12px',
                                border: '1px solid #e2e8f0',
                                borderRadius: '6px',
                                fontSize: '0.95rem',
                                outline: 'none',
                                transition: 'border-color 0.2s'
                            }}
                            onFocus={(e) => e.target.style.borderColor = '#667eea'}
                            onBlur={(e) => e.target.style.borderColor = '#e2e8f0'}
                        />
                    </div>

                    {/* Options List */}
                    <div style={{
                        maxHeight: '200px',
                        overflowY: 'auto'
                    }}>
                        {filteredOptions.length > 0 ? (
                            filteredOptions.map((option, index) => (
                                <div
                                    key={index}
                                    onClick={() => handleOptionClick(option)}
                                    style={{
                                        padding: '10px 12px',
                                        cursor: 'pointer',
                                        borderBottom: index < filteredOptions.length - 1 ? '1px solid #f0f0f0' : 'none',
                                        transition: 'background 0.15s ease',
                                        background: value === option ? '#f0f4ff' : 'white',
                                        color: '#333',
                                        fontSize: '1rem'
                                    }}
                                    onMouseEnter={(e) => {
                                        e.currentTarget.style.background = '#f7fafc';
                                        e.currentTarget.style.fontWeight = '500';
                                    }}
                                    onMouseLeave={(e) => {
                                        e.currentTarget.style.background = value === option ? '#f0f4ff' : 'white';
                                        e.currentTarget.style.fontWeight = '400';
                                    }}
                                >
                                    {option}
                                </div>
                            ))
                        ) : (
                            <div style={{
                                padding: '12px',
                                color: '#999',
                                textAlign: 'center',
                                fontStyle: 'italic'
                            }}>
                                No matches found
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default SearchableDropdown;
