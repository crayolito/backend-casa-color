import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { ContactoService } from './contacto.service';

@ApiTags('contacto')
@Controller()
export class ContactoController {
  constructor(private readonly contactoService: ContactoService) {}

  @Get('public/contacto')
  @ApiOkResponse({
    description: 'Settings de contacto + sucursales (defaults si no hay setting)',
  })
  async getPublic() {
    const data = await this.contactoService.getPublic();
    return { data };
  }
}
