export interface Dimensions {
    width: number;
    height: number;
    depth: number;
}

export interface Product {
    /**
     *  id
     */
    id: string;
    name: string;
    description: string;
    price: number;
    currency: string;
    category: 'electronics' | 'clothing' | 'books' | 'food' | 'other';
    tags: string[];
    stock: number;
    sku: string;
    weight?: number;
    dimensions?: Dimensions;
    images: string[];
    isAvailable: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface CreateProduct {
    name: string;
    description: string;
    price: number;
    currency: string;
    category: 'electronics' | 'clothing' | 'books' | 'food' | 'other';
    tags: string[];
    stock: number;
    sku: string;
    weight?: number;
    dimensions?: Dimensions;
    images: string[];
    isAvailable: boolean;
}

export interface UpdateProduct {
    name?: string;
    description?: string;
    price?: number;
    currency?: string;
    category?: 'electronics' | 'clothing' | 'books' | 'food' | 'other';
    tags?: string[];
    stock?: number;
    sku?: string;
    weight?: number;
    dimensions?: Dimensions;
    images?: string[];
    isAvailable?: boolean;
}
