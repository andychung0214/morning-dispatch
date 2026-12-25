import { Component, input } from '@angular/core';

@Component({
  selector: 'md-icon',
  template: '<svg aria-hidden="true" viewBox="0 0 24 24"><use [attr.href]="\'icons.svg#\' + name()" /></svg>'
})
export class Icon { name = input.required<string>(); }
