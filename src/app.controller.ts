import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service.js';
/**
 * private readonly appService: AppService
 * ====
 * const service = new AppService();
 * const controller = new AppController(service);
 */
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }
}
