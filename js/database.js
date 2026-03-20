/**
 * BENOTUDE - DATABASE MANAGER
 * Seulement livres et stats (localStorage)
 * Auth gérée par Firebase
 */
class Database {
    constructor() {
        this.keys = {
            books: 'benotude_books'
        };
        this.initializeData();
    }

    initializeData() {
        if (!this.getBooks().length) {
            this.loadDefaultBooks();
        }
    }

    loadDefaultBooks() {
        // Ton tableau de 12 livres par défaut (garde-le tel quel)
        const defaultBooks = [
            // ... tes 12 livres ici ...
        ];
        this.saveBooks(defaultBooks);
    }

    getBooks() {
        try {
            const data = localStorage.getItem(this.keys.books);
            return data ? JSON.parse(data) : [];
        } catch (error) {
            console.error('Erreur récupération livres:', error);
            return [];
        }
    }

    saveBooks(books) {
        try {
            localStorage.setItem(this.keys.books, JSON.stringify(books));
        } catch (error) {
            console.error('Erreur sauvegarde livres:', error);
        }
    }

    addBook(bookData) {
        const books = this.getBooks();
        const newBook = {
            id: Date.now(),
            ...bookData,
            date: new Date().toISOString()
        };
        books.unshift(newBook);
        this.saveBooks(books);
        return newBook;
    }

    filterBooks(criteria = {}) {
        const books = this.getBooks();
        return books.filter(book => {
            if (criteria.departement && book.departement !== criteria.departement) return false;
            if (criteria.niveau && book.niveau !== criteria.niveau) return false;
            if (criteria.statut && book.statut !== criteria.statut) return false;
            if (criteria.search) {
                const searchLower = criteria.search.toLowerCase();
                return book.titre.toLowerCase().includes(searchLower) || 
                       book.auteur.toLowerCase().includes(searchLower);
            }
            return true;
        });
    }

    getStats() {
        const books = this.getBooks();
        return {
            totalBooks: books.length,
            availableBooks: books.filter(b => b.statut === 'disponible').length,
            totalUsers: 0, // Peut être remplacé par une requête Firestore plus tard
            totalExchanges: Math.floor(books.length * 0.7)
        };
    }
}

const db = new Database();