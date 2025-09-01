import { Controller, Get, Param } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';

@Controller('external')
export class ExternalController {
  private readonly apiBase = 'http://10.12.15.4:8098';
  private readonly username = 'apiuser_local';
  private readonly password = 'x6TZluUgNl3zlMyt';
  private token: string;

  constructor(private readonly httpService: HttpService) {}

  private async authenticate() {
    const response = await firstValueFrom(
      this.httpService.post(`${this.apiBase}/api/auth/login`, {
        username: this.username,
        password: this.password
      })
    );
    this.token = response.data.token;
  }

  @Get(':type/raw')
  async getRawData(@Param('type') type: string) {
    await this.authenticate();
    
    let endpoint = '';
    switch(type) {
      case 'inventory':
        endpoint = '/api/satis-alis-envanter/get-envanter';
        break;
      case 'sales':
        endpoint = '/api/satis-alis-envanter/get-satislar?beginDate=01.01.2025';
        break;
      case 'purchases':
        endpoint = '/api/satis-alis-envanter/get-alislar?beginDate=01.01.2025';
        break;
    }

    const response = await firstValueFrom(
      this.httpService.get(`${this.apiBase}${endpoint}`, {
        headers: { Authorization: `Bearer ${this.token}` }
      })
    );

    // Return RAW data without any transformation
    return response.data.slice(0, 50); // Top 50 records
  }
}