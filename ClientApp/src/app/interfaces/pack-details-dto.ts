export interface PackItemDto {
    Id: string;
    PackId: string;
    EquipmentId: string;
    Quantity: number;
    Equipment?: { Id: string; Reference: string; Name: string; DailyPriceHT?: number };
}

export interface PackDetailsDto {
    Id: string;
    Reference: string;
    Name: string;
    Description: string;
    DailyPriceHT: number;
    Items?: PackItemDto[];
}
