/* =========================================================
   CineScope — shared film dataset
   Ratings are approximate IMDb-style user scores (out of 10)
   and are used for demonstration purposes.
   ========================================================= */
const FILMS = [
  { id: 1,  title: "The Shawshank Redemption", year: 1994, director: "Frank Darabont",       genre: "Drama",     runtime: 142, rating: 9.3, country: "USA",         stars: "Tim Robbins, Morgan Freeman", mood: ["inspiring", "serious"] },
  { id: 2,  title: "The Godfather",            year: 1972, director: "Francis Ford Coppola", genre: "Crime",     runtime: 175, rating: 9.2, country: "USA",         stars: "Marlon Brando, Al Pacino", mood: ["serious", "dark"] },
  { id: 3,  title: "The Dark Knight",          year: 2008, director: "Christopher Nolan",    genre: "Action",    runtime: 152, rating: 9.0, country: "USA/UK",      stars: "Christian Bale, Heath Ledger", mood: ["dark", "exciting"] },
  { id: 4,  title: "Pulp Fiction",             year: 1994, director: "Quentin Tarantino",    genre: "Crime",     runtime: 154, rating: 8.9, country: "USA",         stars: "John Travolta, Uma Thurman", mood: ["dark", "fun"] },
  { id: 5,  title: "Forrest Gump",             year: 1994, director: "Robert Zemeckis",      genre: "Drama",     runtime: 142, rating: 8.8, country: "USA",         stars: "Tom Hanks, Robin Wright", mood: ["inspiring", "emotional"] },
  { id: 6,  title: "Inception",                year: 2010, director: "Christopher Nolan",    genre: "Sci-Fi",    runtime: 148, rating: 8.8, country: "USA/UK",      stars: "Leonardo DiCaprio, Elliot Page", mood: ["exciting", "mind-bending"] },
  { id: 7,  title: "Interstellar",             year: 2014, director: "Christopher Nolan",    genre: "Sci-Fi",    runtime: 169, rating: 8.7, country: "USA/UK",      stars: "Matthew McConaughey, Anne Hathaway", mood: ["emotional", "mind-bending"] },
  { id: 8,  title: "The Matrix",               year: 1999, director: "Lana & Lilly Wachowski", genre: "Sci-Fi",  runtime: 136, rating: 8.7, country: "USA",         stars: "Keanu Reeves, Carrie-Anne Moss", mood: ["exciting", "mind-bending"] },
  { id: 9,  title: "Spirited Away",            year: 2001, director: "Hayao Miyazaki",       genre: "Animation", runtime: 125, rating: 8.6, country: "Japan",       stars: "Rumi Hiiragi, Miyu Irino (voices)", mood: ["magical", "family"] },
  { id: 10, title: "Parasite",                 year: 2019, director: "Bong Joon-ho",         genre: "Thriller",  runtime: 132, rating: 8.5, country: "South Korea", stars: "Song Kang-ho, Choi Woo-shik", mood: ["dark", "mind-bending"] },
  { id: 11, title: "Gladiator",                year: 2000, director: "Ridley Scott",         genre: "Action",    runtime: 155, rating: 8.5, country: "USA/UK",      stars: "Russell Crowe, Joaquin Phoenix", mood: ["exciting", "serious"] },
  { id: 12, title: "Whiplash",                 year: 2014, director: "Damien Chazelle",      genre: "Drama",     runtime: 106, rating: 8.5, country: "USA",         stars: "Miles Teller, J. K. Simmons", mood: ["intense", "inspiring"] },
  { id: 13, title: "Dune: Part Two",           year: 2024, director: "Denis Villeneuve",     genre: "Sci-Fi",    runtime: 166, rating: 8.5, country: "USA/Canada",  stars: "Timothée Chalamet, Zendaya", mood: ["exciting", "epic"] },
  { id: 14, title: "Coco",                     year: 2017, director: "Lee Unkrich",          genre: "Animation", runtime: 105, rating: 8.4, country: "USA",         stars: "Anthony Gonzalez, Gael García Bernal (voices)", mood: ["family", "emotional"] },
  { id: 15, title: "Oppenheimer",              year: 2023, director: "Christopher Nolan",    genre: "Drama",     runtime: 180, rating: 8.3, country: "USA/UK",      stars: "Cillian Murphy, Emily Blunt", mood: ["serious", "intense"] },
  { id: 16, title: "The Grand Budapest Hotel", year: 2014, director: "Wes Anderson",         genre: "Comedy",    runtime: 99,  rating: 8.1, country: "USA/Germany", stars: "Ralph Fiennes, Tony Revolori", mood: ["fun", "quirky"] },
  { id: 17, title: "Mad Max: Fury Road",       year: 2015, director: "George Miller",        genre: "Action",    runtime: 120, rating: 8.1, country: "Australia/USA", stars: "Tom Hardy, Charlize Theron", mood: ["exciting", "intense"] },
  { id: 18, title: "La La Land",               year: 2016, director: "Damien Chazelle",      genre: "Musical",   runtime: 128, rating: 8.0, country: "USA",         stars: "Ryan Gosling, Emma Stone", mood: ["romantic", "emotional"] },
  { id: 19, title: "Get Out",                  year: 2017, director: "Jordan Peele",         genre: "Horror",    runtime: 104, rating: 7.8, country: "USA",         stars: "Daniel Kaluuya, Allison Williams", mood: ["scary", "mind-bending"] },
  { id: 20, title: "Everything Everywhere All at Once", year: 2022, director: "Daniel Kwan & Daniel Scheinert", genre: "Comedy", runtime: 139, rating: 7.8, country: "USA", stars: "Michelle Yeoh, Ke Huy Quan", mood: ["fun", "mind-bending"] }
];

const GENRES = [...new Set(FILMS.map(f => f.genre))].sort();
